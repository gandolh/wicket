import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { JobRequest, JobView, QueueResponse } from "@wicket/shared";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { loadConfig, SESSION_COOKIE } from "../../config.js";
import { AppTokens } from "../../plugins/app-tokens/tokens.js";
import { openDatabase, type Db } from "../../db/open.js";
import { openAccounts, seedUser } from "../../plugins/auth/accounts.js";
import { answer, closeStubs, stub } from "../../testing/ollama-stub.js";
import { settle, stubRunner } from "../../testing/stub-runner.js";
import { Queue } from "./queue.js";
import { createRunner } from "./runner.js";

/*
 * The paths that TLC finds in .claude/skills/verify-queue, step by step on the real code. A rule marked `it.fails` is
 * broken today: when it turns red, the bug is gone, and the skill says what to do next.
 */

const TOKEN = "b".repeat(64);
const PASSWORD = "p".repeat(12);
const ORIGIN = "http://localhost:5179";
const ask = (content: string): JobRequest => ({ messages: [{ role: "user", content }] });

let dir: string;
let accountsDb: Db;
let servers: FastifyInstance[];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "wicket-replay-"));
  accountsDb = openDatabase(":memory:");
  servers = [];
});

afterEach(async () => {
  for (const server of servers) await server.close();
  await closeStubs();
  accountsDb.close();
  rmSync(dir, { recursive: true, force: true });
});

async function startWicket() {
  const { run, calls } = stubRunner();
  const accounts = openAccounts(accountsDb);
  const server = await buildApp(
    {
      ...loadConfig({}),
      dbPath: join(dir, "wicket.sqlite"),
      appTokens: AppTokens.parse(`just-a-bot=${TOKEN}`),
      publicOrigin: ORIGIN,
    },
    { run, accounts },
  );
  servers.push(server);
  const headers = { authorization: `Bearer ${TOKEN}` };
  return {
    calls,
    submit: async (content: string, key = content) => {
      const res = await server.inject({
        method: "POST",
        url: "/v1/jobs",
        headers: { ...headers, "idempotency-key": key },
        payload: ask(content),
      });
      expect(res.statusCode).toBe(202);
      return res.json<JobView>();
    },
    get: (id: string) => server.inject({ url: `/v1/jobs/${id}`, headers }),
    status: async (id: string) => (await server.inject({ url: `/v1/jobs/${id}`, headers })).json<JobView>().status,
    openPage: async () => {
      await seedUser(accounts, { username: "owner", password: PASSWORD });
      const login = await server.inject({
        method: "POST",
        url: "/auth/login",
        payload: { username: "owner", password: PASSWORD },
      });
      const cookie = login.cookies.find(({ name }) => name === SESSION_COOKIE)!;
      const session = { cookie: `${cookie.name}=${cookie.value}`, origin: ORIGIN };
      return {
        look: async () => (await server.inject({ url: "/v1/queue", headers: session })).json<QueueResponse>(),
        forceClose: (id: string) =>
          server.inject({ method: "POST", url: "/v1/queue/running/cancel", headers: session, payload: { id } }),
      };
    },
  };
}

describe("force close on a call that ends in the same moment", () => {
  async function pressTooLate() {
    const wicket = await startWicket();
    const first = await wicket.submit("first");
    const second = await wicket.submit("second");
    const page = await wicket.openPage();
    const shown = (await page.look()).running!;
    expect(shown.id).toBe(first.id);

    wicket.calls[0]!.answer();
    await settle();
    expect(await wicket.status(first.id)).toBe("done");
    expect(await wicket.status(second.id)).toBe("running");

    expect((await page.forceClose(shown.id)).statusCode).toBe(200);
    return { wicket, first, second };
  }

  it("leaves the answer of the call that had ended", async () => {
    const { wicket, first } = await pressTooLate();
    expect(await wicket.status(first.id)).toBe("done");
  });

  it("leaves the next ticket, which the dialog didn't name, running", async () => {
    const { wicket, second } = await pressTooLate();
    expect(await wicket.status(second.id)).toBe("running");
  });
});

describe("a call sent again because the answer to its POST was lost", () => {
  async function sendTwice() {
    const wicket = await startWicket();
    await wicket.submit("the same call", "one key");
    const again = await wicket.submit("the same call", "one key");
    wicket.calls[0]!.answer({ text: "the answer" });
    await settle();
    return { wicket, again };
  }

  it("gets its answer", async () => {
    const { wicket, again } = await sendTwice();
    wicket.calls[1]?.answer({ text: "the answer" });
    await settle();
    expect((await wicket.get(again.id)).json<JobView>()).toMatchObject({
      status: "done",
      result: { text: "the answer" },
    });
  });

  it.fails("reaches the model once", async () => {
    const { wicket } = await sendTwice();
    expect(wicket.calls).toHaveLength(1);
  });
});

describe("a server that is killed while two tickets are out", () => {
  // Nothing of the queue is written at a kill, so a second server on the same file finds what it would find after one.
  // The first server is closed only after the test.
  async function killAndStart() {
    const before = await startWicket();
    const old = [await before.submit("first"), await before.submit("second")];
    const after = await startWicket();
    return { old, after, next: await after.submit("third") };
  }

  it("tells an app that its old ticket is gone, whatever runs now", async () => {
    const { old, after } = await killAndStart();
    for (const { id } of old) expect((await after.get(id)).statusCode).toBe(404);
  });

  it.fails("doesn't give out a ticket number again", async () => {
    const { old, next } = await killAndStart();
    expect(old.map(({ ticket }) => ticket)).not.toContain(next.ticket);
  });
});

describe("force close with the real runner", () => {
  it.each(["before the answer starts", "in the middle of the answer"])(
    "closes the call's connection before the next call arrives, %s",
    async (moment) => {
      const cloud = await stub();
      let open = 0;
      const openAtArrival: number[] = [];
      let secondArrived!: () => void;
      const second = new Promise<void>((resolve) => (secondArrived = resolve));
      cloud.handle((_req, res) => {
        open += 1;
        openAtArrival.push(open);
        res.on("close", () => (open -= 1));
        if (openAtArrival.length === 2) {
          answer(res, "second");
          secondArrived();
        } else if (moment === "in the middle of the answer") {
          res.writeHead(200, { "content-type": "application/json" });
          res.write('{"message":');
        }
      });
      const run = createRunner({ cloud: { url: cloud.url, model: "gpt-oss:120b", apiKey: "k", timeoutMs: 20_000 } });
      const queue = new Queue({ run, record: () => undefined });
      const { id } = queue.submit("app", ask("first"));
      queue.submit("app", ask("second"));
      await cloud.reached;

      expect(queue.forceClose(id)).toBe(true);
      await second;
      expect(openAtArrival).toEqual([1, 1]);
    },
  );
});

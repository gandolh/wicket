import type { AddressInfo } from "node:net";
import { Writable } from "node:stream";
import type { ErrorBody, JobView } from "@wicket/shared";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { loadConfig } from "../../config.js";
import { openDatabase } from "../../db/open.js";
import { Records } from "../records/index.js";
import { AppTokens } from "../../plugins/app-tokens/tokens.js";
import { settle, stubRunner, type StubCall } from "../../testing/stub-runner.js";

const BOT_TOKEN = "b".repeat(64);
const BOT = { authorization: `Bearer ${BOT_TOKEN}` };

let app: FastifyInstance;
let calls: StubCall[];
let logged: string;

async function start(options: { records?: Records } = {}): Promise<void> {
  const stub = stubRunner();
  calls = stub.calls;
  logged = "";
  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      logged += chunk.toString();
      done();
    },
  });
  app = await buildApp(
    { ...loadConfig({}), dbPath: ":memory:", appTokens: AppTokens.parse(`just-a-bot=${BOT_TOKEN}`) },
    { run: stub.run, server: { logger: { level: "trace", stream } }, ...options },
  );
}

afterEach(async () => {
  await app.close();
});

describe("the job routes' schemas", () => {
  it("answer a bad body with a 400 that names the field and never echoes a value", async () => {
    await start();
    const bodies = [
      { messages: [{ role: "PROMPT-a-role", content: "PROMPT-the-flat-on-strada-lalelelor" }] },
      { messages: [{ role: "user", content: "PROMPT-the-flat-on-strada-lalelelor" }], format: "PROMPT-a-format" },
    ];
    const messages: string[] = [];
    for (const payload of bodies) {
      const res = await app.inject({ method: "POST", url: "/v1/jobs", headers: BOT, payload });
      expect(res.statusCode).toBe(400);
      expect(res.body).not.toContain("PROMPT-");
      const body = res.json<ErrorBody>();
      expect(body.code).toBe("invalid_request");
      messages.push(body.message);
    }
    expect(messages[0]).toMatch(/^messages\.0\.role: /);
    expect(messages[1]).toMatch(/^format: /);
    expect(calls).toHaveLength(0);
    expect(logged).not.toContain("PROMPT-");
  });

  it("answer a reply that fails its schema with the contract's 500, with no answer text in the body or the log", async () => {
    await start();
    const { id } = (
      await app.inject({
        method: "POST",
        url: "/v1/jobs",
        headers: BOT,
        payload: { messages: [{ role: "user", content: "hello" }] },
      })
    ).json<JobView>();
    calls[0]!.answer({ text: "ANSWER-three-rooms-second-floor", model: 7 as unknown as string });
    await settle();
    const res = await app.inject({ url: `/v1/jobs/${id}`, headers: BOT });
    expect(res.statusCode).toBe(500);
    expect(res.json<ErrorBody>()).toEqual({ code: "internal", message: "Wicket hit an error; see its log" });
    expect(logged).toContain("a reply doesn't match its response schema");
    expect(logged).not.toContain("ANSWER-");
  });
});

describe("the Idempotency-Key header", () => {
  const post = (key?: string) =>
    app.inject({
      method: "POST",
      url: "/v1/jobs",
      headers: { ...BOT, ...(key !== undefined && { "idempotency-key": key }) },
      payload: { messages: [{ role: "user", content: "hello" }] },
    });

  it("gives the same key one ticket, and no key a new ticket each time", async () => {
    await start();
    const key = "k".repeat(100);
    const first = await post(key);
    const again = await post(key);
    expect(again.statusCode).toBe(202);
    expect(again.json<JobView>().id).toBe(first.json<JobView>().id);
    expect((await post()).json<JobView>().ticket).toBe(2);
    expect((await post()).json<JobView>().ticket).toBe(3);
    expect(logged).not.toContain(key);
  });

  it("answers an empty or an overlong key with a 400, and takes no ticket", async () => {
    await start();
    for (const key of ["", "k".repeat(101)]) {
      const res = await post(key);
      expect(res.statusCode).toBe(400);
      expect(res.json<ErrorBody>().code).toBe("invalid_request");
      expect(res.json<ErrorBody>().message).toMatch(/^idempotency-key: /);
    }
    expect(calls).toHaveLength(0);
  });
});

describe("a ticket number that can't be written", () => {
  it("fails the POST with the contract's 500, and nothing joins the line", async () => {
    const db = openDatabase(":memory:");
    await start({ records: new Records(db) });
    db.pragma("query_only = ON");
    const post = () =>
      app.inject({
        method: "POST",
        url: "/v1/jobs",
        headers: BOT,
        payload: { messages: [{ role: "user", content: "hello" }] },
      });
    const refused = await post();
    expect(refused.statusCode).toBe(500);
    expect(refused.json<ErrorBody>()).toEqual({ code: "internal", message: "Wicket hit an error; see its log" });
    expect(calls).toHaveLength(0);
    db.pragma("query_only = OFF");
    expect((await post()).json<JobView>()).toMatchObject({ ticket: 1, status: "running" });
    await app.close();
    db.close();
  });
});

describe("closing the app", () => {
  it("answers a long poll it holds at once, as cancelled, instead of waiting for it", async () => {
    await start();
    await app.listen({ host: "127.0.0.1", port: 0 });
    const { port } = app.server.address() as AddressInfo;
    const post = (content: string) =>
      fetch(`http://127.0.0.1:${port}/v1/jobs`, {
        method: "POST",
        headers: { ...BOT, "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content }] }),
      });
    await post("runs");
    const { id } = (await (await post("waits behind it")).json()) as JobView;
    const polled = fetch(`http://127.0.0.1:${port}/v1/jobs/${id}?wait=25`, { headers: BOT });
    await new Promise((resolve) => setTimeout(resolve, 100));
    const started = Date.now();
    await app.close();
    const res = await polled;
    expect(Date.now() - started).toBeLessThan(2_000);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id, status: "cancelled", error: "the server restarted" });
  });
});

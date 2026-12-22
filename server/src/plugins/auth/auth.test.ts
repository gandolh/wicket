import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { QueueResponse } from "@wicket/shared";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { loadConfig } from "../../config.js";
import { openDatabase, type Db } from "../../db/open.js";
import { stubRunner } from "../../testing/stub-runner.js";
import { AppTokens } from "../app-tokens/tokens.js";
import { openAccounts, seedUser } from "./accounts.js";

const BOT_TOKEN = "b".repeat(64);
const BOT = { authorization: `Bearer ${BOT_TOKEN}` };
const PASSWORD = "p".repeat(12);

const ADMIN = [
  ["GET", "/v1/queue"],
  ["HEAD", "/v1/queue"],
  ["POST", "/v1/queue/running/cancel"],
  ["POST", "/v1/queue/clear"],
  ["GET", "/v1/records"],
  ["HEAD", "/v1/records"],
] as const;

const JOBS = [
  ["POST", "/v1/jobs"],
  ["GET", "/v1/jobs/anything"],
  ["HEAD", "/v1/jobs/anything"],
  ["DELETE", "/v1/jobs/anything"],
] as const;

const encoded = (path: string) => path.replace(/[^/]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);
const upperHex = (path: string) => encoded(path).replace(/%../g, (hex) => hex.toUpperCase());
const firstLetter = (path: string) => `/${encoded(path.slice(1, 2))}${path.slice(2)}`;

const spellings = (path: string) =>
  [firstLetter(path), encoded(path), upperHex(path), `${firstLetter(path)}?x=1`].flatMap((url) => [
    url,
    `/wicket-api${url}`,
  ]);

let app: FastifyInstance;
let db: Db;
let webDist: string;
let cookie: string;

beforeEach(async () => {
  webDist = mkdtempSync(join(tmpdir(), "wicket-guard-"));
  writeFileSync(join(webDist, "index.html"), "<!doctype html><title>Wicket</title>");
  db = openDatabase(":memory:");
  const accounts = openAccounts(db);
  await seedUser(accounts, { username: "owner", password: PASSWORD });
  app = await buildApp(
    { ...loadConfig({}), dbPath: ":memory:", appTokens: AppTokens.parse(`just-a-bot=${BOT_TOKEN}`) },
    { run: stubRunner().run, accounts, webDist },
  );
  const login = await app.inject({
    method: "POST",
    url: "/wicket-api/auth/login",
    payload: { username: "owner", password: PASSWORD },
  });
  cookie = String(login.headers["set-cookie"]).split(";")[0] ?? "";
});
afterEach(async () => {
  await app.close();
  db.close();
  rmSync(webDist, { recursive: true, force: true });
});

describe("the guards follow the matched route", () => {
  it("keep the admin routes behind a session however the path is written, an app token or not", async () => {
    for (const [method, path] of ADMIN) {
      const plain = await app.inject({ method, url: path });
      expect(plain.statusCode, `${method} ${path}`).toBe(401);
      for (const url of spellings(path)) {
        for (const headers of [{}, BOT]) {
          const res = await app.inject({ method, url, headers });
          expect(res.statusCode, `${method} ${url}`).toBe(401);
          expect(res.body, `${method} ${url}`).toBe(plain.body);
        }
      }
    }
  });

  it("keep the job routes behind an app's token however the path is written, a session or not", async () => {
    const payload = { messages: [{ role: "user", content: "hello" }] };
    for (const [method, path] of JOBS) {
      const plain = await app.inject({ method, url: path });
      expect(plain.statusCode, `${method} ${path}`).toBe(401);
      for (const url of spellings(path)) {
        for (const headers of [{}, { cookie }]) {
          const res = await app.inject({ method, url, headers, ...(method === "POST" && { payload }) });
          expect(res.statusCode, `${method} ${url}`).toBe(401);
          expect(res.body, `${method} ${url}`).toBe(plain.body);
        }
      }
    }
    const queue = await app.inject({ url: "/v1/queue", headers: { cookie } });
    expect(queue.json<QueueResponse>()).toMatchObject({ running: null, waiting: [] });
  });

  it("open nothing for a path that is only close to a route's", async () => {
    for (const [method, path] of [...ADMIN, ...JOBS]) {
      const last = path.lastIndexOf("/");
      const letter = firstLetter(path);
      for (const url of [
        `${path.slice(0, last)}%2f${path.slice(last + 1)}`,
        `${firstLetter(path.slice(0, last))}%2F${path.slice(last + 1)}`,
        letter.replace("%", "%25"),
        `${letter}/`,
        `/${letter}`,
        `${letter.slice(0, last + 2)}/${letter.slice(last + 2)}`,
      ]) {
        const res = await app.inject({ method, url });
        expect([401, 404], `${method} ${url} answered ${res.statusCode}`).toContain(res.statusCode);
      }
      const options = await app.inject({ method: "OPTIONS", url: letter });
      expect([401, 404], `OPTIONS ${letter} answered ${options.statusCode}`).toContain(options.statusCode);
    }
  });

  it("let the right caller through however the path is written", async () => {
    const queue = await app.inject({ url: encoded("/v1/queue"), headers: { cookie } });
    expect(queue.statusCode).toBe(200);
    const job = await app.inject({
      method: "POST",
      url: encoded("/v1/jobs"),
      headers: BOT,
      payload: { messages: [{ role: "user", content: "hello" }] },
    });
    expect(job.statusCode).toBe(202);
  });

  it("keep health, the metrics and the page open, and an unknown path closed", async () => {
    for (const path of ["/v1/health", encoded("/v1/health"), "/metrics", "/wicket/", "/wicket/login"]) {
      expect((await app.inject({ url: path })).statusCode, path).toBe(200);
    }
    for (const [method, url] of [
      ["GET", "/v1/nothing-here"],
      ["DELETE", "/v1/queue"],
      ["GET", "/v1/jobs"],
    ] as const) {
      expect((await app.inject({ method, url })).statusCode, `${method} ${url}`).toBe(401);
    }
  });
});

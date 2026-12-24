import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";
import type { AppCounts, ErrorBody } from "@wicket/shared";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/open.js";
import { errors } from "../../plugins/errors.js";
import { recordRoutes, type RecordsRoutesOptions } from "./routes.js";
import { Records, type StoredRecord } from "./store.js";

const NOW = Date.UTC(2026, 10, 11, 12);

const row: StoredRecord = {
  id: 1,
  app: "just-a-bot",
  ticket: 7,
  model: "gpt-oss:120b",
  calls: 1,
  outcome: "ok",
  reason: null,
  queuedAt: NOW - 3_000,
  startedAt: NOW - 2_000,
  finishedAt: NOW - 1_000,
  waitMs: 1_000,
  runMs: 1_000,
};
const counts: AppCounts = { app: "just-a-bot", total: 1, ok: 1, failed: 0, cancelled: 0 };

let app: FastifyInstance;
afterEach(async () => {
  await app.close();
});

async function recordsApp(records: RecordsRoutesOptions["records"]): Promise<FastifyInstance> {
  const bare = Fastify();
  bare.setValidatorCompiler(validatorCompiler);
  bare.setSerializerCompiler(serializerCompiler);
  await bare.register(errors);
  await bare.register(recordRoutes, { records, now: () => NOW });
  return bare;
}

describe("GET /v1/records", () => {
  it("sends only the contract's fields: a column the schema doesn't name never leaves the server", async () => {
    const leakyRow = { ...row, prompt: "PROMPT-a-column-added-later" };
    const leakyCounts = { ...counts, prompt: "PROMPT-in-the-counts" };
    const limits: number[] = [];
    app = await recordsApp({
      recent: (limit) => {
        limits.push(limit);
        return [leakyRow];
      },
      countsSince: () => [leakyCounts],
    });
    const res = await app.inject({ url: "/v1/records" });
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toContain("PROMPT-");
    const sent = { ...row, calls: undefined };
    expect(res.json()).toEqual({ records: [sent], counts: { day: [counts], week: [counts] } });
    expect(res.json<{ records: object[] }>().records[0]).not.toHaveProperty("calls");
    expect(limits).toEqual([50]);
  });

  it("gives a failure's word, and null for a failure kept without one or with a word this build doesn't know", async () => {
    const db = openDatabase(":memory:");
    try {
      const records = new Records(db);
      records.add({ ...row, ticket: 7, outcome: "failed", reason: "quota" });
      const insert = db.prepare(
        `INSERT INTO records (app, ticket, outcome, reason, queued_at, finished_at, wait_ms)
         VALUES ('just-a-bot', ?, 'failed', ?, 1, ?, 1)`,
      );
      insert.run(6, null, NOW - 2_000);
      insert.run(5, "PROMPT-a-word-of-a-later-build", NOW - 3_000);
      app = await recordsApp(records);
      const res = await app.inject({ url: "/v1/records" });
      expect(res.statusCode).toBe(200);
      expect(res.body).not.toContain("PROMPT-");
      const sent = res.json<{ records: { ticket: number; outcome: string; reason: string | null }[] }>().records;
      expect(sent.map((r) => [r.ticket, r.outcome, r.reason])).toEqual([
        [7, "failed", "quota"],
        [6, "failed", null],
        [5, "failed", null],
      ]);
    } finally {
      db.close();
    }
  });

  it("never sends a reason that is no word of the list", async () => {
    const sentence = "the cloud model answered 500: PROMPT-a-flat-near-the-park";
    const leaky = { ...row, outcome: "failed", reason: sentence } as unknown as StoredRecord;
    app = await recordsApp({ recent: () => [leaky], countsSince: () => [] });
    const res = await app.inject({ url: "/v1/records" });
    expect(res.statusCode).toBe(500);
    expect(res.body).not.toContain("PROMPT-");
  });

  it("refuses a limit past 200 with the contract's 400, naming the field", async () => {
    app = await recordsApp({ recent: () => [], countsSince: () => [] });
    const res = await app.inject({ url: "/v1/records?limit=900" });
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorBody>()).toEqual({
      code: "invalid_request",
      message: "limit: Too big: expected number to be <=200",
    });
  });
});

import {
  FINAL_STATUSES,
  type FailureReason,
  type JobRequest,
  type JobResult,
  type JobView,
  type Message,
} from "@wicket/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CloudSettings } from "../../config.js";
import { openDatabase } from "../../db/open.js";
import { answer, closeStubs, deadUrl, refuse, stub, type Handler } from "../../testing/ollama-stub.js";
import { Records, type JobRecord } from "../records/index.js";
import { Queue, type RunContext, type Runner } from "./queue.js";
import { createRunner, NO_KEY_ERROR } from "./runner.js";

afterEach(closeStubs);

const PROMPT = "PROMPT-a-flat-near-the-park-5e1b";
const ask: JobRequest = { messages: [{ role: "user", content: PROMPT }] };
const KEY = "k".repeat(40);

function cloudAt(url: string, timeoutMs = 2_000): CloudSettings {
  return { url, model: "gpt-oss:120b", apiKey: KEY, timeoutMs };
}

function context(signal = new AbortController().signal): RunContext & { attempts: string[] } {
  const attempts: string[] = [];
  return { signal, attempts, attempt: (model) => void attempts.push(model) };
}

describe("the cloud", () => {
  it("answers with the text and the model", async () => {
    const cloud = await stub();
    cloud.handle((_req, res) => answer(res, "  from the cloud  "));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    const ctx = context();
    await expect(run(ask, ctx)).resolves.toEqual({ text: "from the cloud", model: "gpt-oss:120b" });
    expect(ctx.attempts).toEqual(["gpt-oss:120b"]);
    expect(cloud.seen[0]!.headers.authorization).toBe(`Bearer ${KEY}`);
    expect(cloud.seen[0]!.body).toEqual({ model: "gpt-oss:120b", stream: false, messages: ask.messages });
    expect(cloud.seen[0]!.body).not.toHaveProperty("keep_alive");
  });

  it("sends no think field when the level is unset", async () => {
    const cloud = await stub();
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    await run(ask, context());
    expect(Object.keys(cloud.seen[0]!.body).sort()).toEqual(["messages", "model", "stream"]);
  });

  it("sends the level when it is set", async () => {
    const cloud = await stub();
    const run = createRunner({ cloud: { ...cloudAt(cloud.url), think: "low" } });
    await run(ask, context());
    expect(cloud.seen[0]!.body.think).toBe("low");
  });

  it("returns the content alone and keeps the thinking out of the log and the error", async () => {
    const THOUGHT = "THOUGHT-weighing-the-flat-9c4d";
    const cloud = await stub();
    cloud.handle((_req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ message: { role: "assistant", thinking: THOUGHT, content: "the answer" }, done: true }));
    });
    const logged: string[] = [];
    const run = createRunner({
      cloud: { ...cloudAt(cloud.url), think: "high" },
      log: { error: (m) => logged.push(m) },
    });
    const result = await run(ask, context());
    expect(result).toEqual({ text: "the answer", model: "gpt-oss:120b" });
    expect(JSON.stringify(result)).not.toContain(THOUGHT);
    expect(logged).toEqual([]);
  });

  function reply(message: Record<string, unknown>): Handler {
    return (_req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ model: "x", message: { role: "assistant", ...message }, done: true }));
    };
  }

  it("fails a reply that only reasoned as thinking-only, with the fixed message", async () => {
    const cloud = await stub();
    cloud.handle(reply({ thinking: "the reasoning", content: "  " }));
    const logged: string[] = [];
    const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
    await expect(run(ask, context())).rejects.toThrow(/^the cloud model answered with reasoning and no answer$/);
    expect(logged).toEqual(["the cloud failed (thinking-only)"]);
  });

  const blanks: [string, Record<string, unknown>][] = [
    ["both blank", { thinking: "   ", content: "" }],
    ["no thinking at all", { content: " " }],
    ["thinking that is not a string", { thinking: 42, content: "" }],
  ];
  for (const [name, message] of blanks) {
    it(`fails a blank reply with ${name} as empty`, async () => {
      const cloud = await stub();
      cloud.handle(reply(message));
      const logged: string[] = [];
      const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
      await expect(run(ask, context())).rejects.toThrow(/^the cloud model sent an empty answer$/);
      expect(logged).toEqual(["the cloud failed (empty)"]);
    });
  }
});

describe("the answer's format", () => {
  const SCHEMA = { type: "object", properties: { rooms: { type: "integer" } }, required: ["rooms"] };

  function answering(...answers: string[]): Handler {
    return (_req, res) => answer(res, answers.shift() ?? "no more answers");
  }

  function bodyOf(cloud: { seen: { body: Record<string, unknown> }[] }, n: number): Record<string, unknown> {
    const seen = cloud.seen[n];
    if (!seen) throw new Error(`the stub saw no request ${n}`);
    return seen.body;
  }

  function sentMessages(cloud: { seen: { body: Record<string, unknown> }[] }, n: number): Message[] {
    return bodyOf(cloud, n).messages as Message[];
  }

  it("leaves a plain job as it was: no format sent, no instruction, the answer as written", async () => {
    const cloud = await stub();
    cloud.handle(answering("  Two rooms, I think.  "));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    const ctx = context();
    await expect(run({ ...ask, format: "plain" }, ctx)).resolves.toEqual({
      text: "Two rooms, I think.",
      model: "gpt-oss:120b",
    });
    expect(cloud.seen).toHaveLength(1);
    expect(Object.keys(bodyOf(cloud, 0)).sort()).toEqual(["messages", "model", "stream"]);
    expect(sentMessages(cloud, 0)).toEqual(ask.messages);
    expect(ctx.attempts).toHaveLength(1);
  });

  it("a request with no format sends the same body as before and takes prose", async () => {
    const cloud = await stub();
    cloud.handle(answering("not JSON at all"));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    await expect(run(ask, context())).resolves.toMatchObject({ text: "not JSON at all" });
    expect(cloud.seen).toHaveLength(1);
    expect(bodyOf(cloud, 0)).toEqual({ model: "gpt-oss:120b", stream: false, messages: ask.messages });
  });

  it("json: passes format on, adds the instruction, and takes a fenced answer re-serialised", async () => {
    const cloud = await stub();
    cloud.handle(answering('```json\n{ "rooms": 2 }\n```'));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    const ctx = context();
    await expect(run({ ...ask, format: "json" }, ctx)).resolves.toEqual({ text: '{"rooms":2}', model: "gpt-oss:120b" });
    expect(cloud.seen).toHaveLength(1);
    expect(bodyOf(cloud, 0).format).toBe("json");
    const sent = sentMessages(cloud, 0);
    expect(sent.slice(0, -1)).toEqual(ask.messages);
    expect(sent.at(-1)).toMatchObject({ role: "system", content: expect.stringMatching(/JSON only/) });
    expect(ctx.attempts).toHaveLength(1);
  });

  it("json: a prose answer is asked again once, in the same job, then accepted", async () => {
    const cloud = await stub();
    cloud.handle(answering("Sure! The flat has two rooms.", '{"rooms": 2}'));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    const ctx = context();
    await expect(run({ ...ask, format: "json" }, ctx)).resolves.toEqual({ text: '{"rooms":2}', model: "gpt-oss:120b" });
    expect(cloud.seen).toHaveLength(2);
    expect(ctx.attempts).toEqual(["gpt-oss:120b", "gpt-oss:120b"]);
    const first = sentMessages(cloud, 0);
    const second = sentMessages(cloud, 1);
    expect(second.slice(0, first.length)).toEqual(first);
    expect(second.slice(first.length)).toEqual([
      { role: "assistant", content: "Sure! The flat has two rooms." },
      { role: "user", content: expect.stringMatching(/not valid JSON/) },
    ]);
    expect(bodyOf(cloud, 1).format).toBe("json");
  });

  it("json: wrong twice ends the job failed as format_mismatch, the answer in no error or log line", async () => {
    const MARKER = "ANSWER-prose-from-the-model-31f0";
    const cloud = await stub();
    cloud.handle(answering(`${MARKER} one`, `${MARKER} two`));
    const logged: string[] = [];
    const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
    const error = await run({ ...ask, format: "json" }, context()).catch((e: unknown) => e as Error);
    expect((error as Error).message).toBe("the model's answer was not valid JSON after one retry");
    expect(logged).toEqual(["a job failed (format_mismatch)"]);
    expect(cloud.seen).toHaveLength(2);
    expect((error as Error).message).not.toContain(MARKER);
    expect((error as Error).message).not.toContain(PROMPT);
    expect(logged.join("\n")).not.toContain(MARKER);
  });

  it("a schema: passed on as it is, and a mismatch is asked again with the validation error", async () => {
    const cloud = await stub();
    cloud.handle(answering('{"rooms": "two"}', '{"rooms": 2}'));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    await expect(run({ ...ask, format: SCHEMA }, context())).resolves.toMatchObject({ text: '{"rooms":2}' });
    expect(cloud.seen.map((s) => s.body.format)).toEqual([SCHEMA, SCHEMA]);
    expect(sentMessages(cloud, 0).at(-1)?.content).toContain(JSON.stringify(SCHEMA));
    expect(sentMessages(cloud, 1).at(-1)).toEqual({
      role: "user",
      content: expect.stringContaining("/rooms must be integer"),
    });
  });

  it("a schema wrong twice fails with the first error's path and keyword", async () => {
    const MARKER = "ANSWER-rooms-as-words-0b6c";
    const cloud = await stub();
    cloud.handle(answering(JSON.stringify({ rooms: MARKER }), JSON.stringify({ rooms: MARKER })));
    const logged: string[] = [];
    const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
    await expect(run({ ...ask, format: SCHEMA }, context())).rejects.toThrow(
      /^the model's answer did not match the schema after one retry: \/rooms \(type\)$/,
    );
    expect(logged).toEqual(["a job failed (format_mismatch)"]);
  });

  it("a schema that can't be compiled fails at once, asking nothing", async () => {
    const cloud = await stub();
    const logged: string[] = [];
    const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
    const ctx = context();
    await expect(run({ ...ask, format: { type: "no-such-type" } }, ctx)).rejects.toThrow(
      /^the format is not a JSON schema Wicket can check$/,
    );
    expect(cloud.seen).toHaveLength(0);
    expect(ctx.attempts).toEqual([]);
    expect(logged).toEqual(["a job failed (bad-schema)"]);
  });

  it("a cloud failure on the retry fails the job with the cloud's reason", async () => {
    const cloud = await stub();
    let calls = 0;
    cloud.handle((_req, res) => (calls++ === 0 ? answer(res, "prose") : refuse(res, 429, "usage limit")));
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    await expect(run({ ...ask, format: "json" }, context())).rejects.toThrow(
      /^the cloud model answered 429: usage limit$/,
    );
  });

  it("the time limit covers both calls", async () => {
    const cloud = await stub();
    let calls = 0;
    cloud.handle((_req, res) => {
      const content = calls++ === 0 ? "prose" : '{"rooms": 2}';
      setTimeout(() => answer(res, content), 300);
    });
    const run = createRunner({ cloud: cloudAt(cloud.url, 450) });
    await expect(run({ ...ask, format: "json" }, context())).rejects.toThrow(/^the cloud model took longer than 0 s$/);
    expect(cloud.seen).toHaveLength(2);
    await cloud.hungUp;
  });
});

describe("failing", () => {
  const failures: [string, Handler, RegExp][] = [
    ["a 500", (_req, res) => refuse(res, 500, "internal error"), /^the cloud model answered 500: internal error$/],
    [
      "a 429 (quota)",
      (_req, res) => refuse(res, 429, "you have reached your usage limit"),
      /^the cloud model answered 429: you have reached/,
    ],
    [
      "a 401 (bad key)",
      (_req, res) => refuse(res, 401, "unauthorized"),
      /^the cloud model answered 401: unauthorized$/,
    ],
    [
      "a body that isn't JSON",
      (_req, res) => res.end("<html>bad gateway</html>"),
      /^the cloud model sent a body that is not JSON$/,
    ],
    ["an empty answer", (_req, res) => answer(res, "   "), /^the cloud model sent an empty answer$/],
    ["a body that is only null", (_req, res) => res.end("null"), /^the cloud model sent an empty answer$/],
    [
      "an error in a 200",
      (_req, res) => refuse(res, 200, "model not loaded"),
      /^the cloud model sent an error: model not loaded$/,
    ],
  ];

  for (const [name, handler, reason] of failures) {
    it(`fails on ${name}, with the reason`, async () => {
      const cloud = await stub();
      cloud.handle(handler);
      const logged: string[] = [];
      const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
      const error = await run(ask, context()).catch((e: unknown) => e as Error);
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(reason);
      expect(logged).toHaveLength(1);
      expect(logged[0]).toMatch(/^the cloud failed \(/);
      expect(cloud.seen).toHaveLength(1);
    });
  }

  it("fails when the cloud takes too long, and aborts its request", async () => {
    const cloud = await stub();
    cloud.handle(() => undefined);
    const run = createRunner({ cloud: cloudAt(cloud.url, 100) });
    await expect(run(ask, context())).rejects.toThrow(/^the cloud model took longer than 0 s$/);
    await cloud.hungUp;
  });

  it("fails when the cloud can't be reached", async () => {
    const run = createRunner({ cloud: cloudAt(await deadUrl()) });
    await expect(run(ask, context())).rejects.toThrow(/^the cloud model could not be reached$/);
  });

  it("fails at once with no key, asking nothing", async () => {
    const logged: string[] = [];
    const run = createRunner({ cloud: undefined, log: { error: (m) => logged.push(m) } });
    const ctx = context();
    await expect(run(ask, ctx)).rejects.toThrow(NO_KEY_ERROR);
    expect(ctx.attempts).toEqual([]);
    expect(logged).toEqual(["a job failed: no OLLAMA_API_KEY"]);
  });

  it("never puts the prompt in the log", async () => {
    const cloud = await stub();
    cloud.handle((_req, res) => refuse(res, 503, `overloaded while reading ${PROMPT}`));
    const logged: string[] = [];
    const run = createRunner({ cloud: cloudAt(cloud.url), log: { error: (m) => logged.push(m) } });
    await expect(run(ask, context())).rejects.toThrow(/^the cloud model answered 503: /);
    expect(logged).toEqual(["the cloud failed (503)"]);
    expect(logged.join("\n")).not.toContain(PROMPT);
  });
});

describe("in the queue", () => {
  function queueWith(cloud: CloudSettings | undefined, logged: string[] = []) {
    const records: JobRecord[] = [];
    const run = createRunner({ cloud, log: { error: (m) => logged.push(m) } });
    const queue = new Queue({ run, record: (r) => records.push(r) });
    return { queue, records };
  }

  async function finished(queue: Queue, id: string): Promise<JobView | undefined> {
    for (;;) {
      const view = await queue.waitForChange(id, "app", 1_000);
      if (!view || FINAL_STATUSES.has(view.status)) return view;
    }
  }

  it("a cloud failure ends the job failed with the reason, and the next ticket runs", async () => {
    const cloud = await stub();
    let calls = 0;
    cloud.handle((_req, res) =>
      calls++ === 0 ? refuse(res, 429, "you have reached your usage limit") : answer(res, "second"),
    );
    const { queue, records } = queueWith(cloudAt(cloud.url));
    const first = queue.submit("app", ask);
    const second = queue.submit("app", ask);
    await expect(finished(queue, second.id)).resolves.toMatchObject({
      status: "done",
      result: { text: "second", model: "gpt-oss:120b" },
    });
    expect(queue.get(first.id, "app")).toMatchObject({
      status: "failed",
      error: "the cloud model answered 429: you have reached your usage limit",
    });
    expect(records.map((r) => r.outcome)).toEqual(["failed", "ok"]);
  });

  it("a reply that only reasoned ends the job failed, its reasoning in no log line, error or record", async () => {
    const THOUGHT = "THOUGHT-only-reasoning-no-answer-2b7e";
    const cloud = await stub();
    cloud.handle((_req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ message: { role: "assistant", thinking: THOUGHT, content: "" }, done: true }));
    });
    const logged: string[] = [];
    const { queue, records } = queueWith(cloudAt(cloud.url), logged);
    const job = queue.submit("app", ask);
    const view = await finished(queue, job.id);
    expect(view).toMatchObject({ status: "failed", error: "the cloud model answered with reasoning and no answer" });
    expect(logged).toEqual(["the cloud failed (thinking-only)"]);
    expect(records.map((r) => r.outcome)).toEqual(["failed"]);
    expect(JSON.stringify(view)).not.toContain(THOUGHT);
    expect(JSON.stringify(records)).not.toContain(THOUGHT);
    expect(logged.join("\n")).not.toContain(THOUGHT);
  });

  it("a job's record counts its calls: one, or two when the format asked again", async () => {
    const cloud = await stub();
    const answers = ["plain words", "prose first", '{"rooms": 2}'];
    cloud.handle((_req, res) => answer(res, answers.shift() ?? ""));
    const { queue, records } = queueWith(cloudAt(cloud.url));
    const plain = queue.submit("app", ask);
    const json = queue.submit("app", { ...ask, format: "json" });
    await finished(queue, plain.id);
    await expect(finished(queue, json.id)).resolves.toMatchObject({ status: "done", result: { text: '{"rooms":2}' } });
    expect(records.map((r) => [r.outcome, r.calls])).toEqual([
      ["ok", 1],
      ["ok", 2],
    ]);
  });

  it("a format wrong twice ends the job failed as format_mismatch, with two calls and no answer text", async () => {
    const MARKER = "ANSWER-kept-nowhere-e5d2";
    const cloud = await stub();
    cloud.handle((_req, res) => answer(res, `${MARKER} prose`));
    const logged: string[] = [];
    const { queue, records } = queueWith(cloudAt(cloud.url), logged);
    const job = queue.submit("app", { ...ask, format: "json" });
    const view = await finished(queue, job.id);
    expect(view).toMatchObject({ status: "failed", error: "the model's answer was not valid JSON after one retry" });
    expect(records).toEqual([expect.objectContaining({ outcome: "failed", calls: 2 })]);
    expect(logged).toEqual(["a job failed (format_mismatch)"]);
    for (const kept of [JSON.stringify(view), JSON.stringify(records), logged.join("\n")]) {
      expect(kept).not.toContain(MARKER);
      expect(kept).not.toContain(PROMPT);
    }
  });

  it("with no key, a job ends failed with the reason", async () => {
    const { queue, records } = queueWith(undefined);
    const job = queue.submit("app", ask);
    await expect(finished(queue, job.id)).resolves.toMatchObject({ status: "failed", error: NO_KEY_ERROR });
    expect(records[0]).toMatchObject({ outcome: "failed", model: null, calls: 0 });
  });

  it("force close aborts the cloud's request and ends the job cancelled", async () => {
    const cloud = await stub();
    cloud.handle(() => undefined);
    const { queue, records } = queueWith(cloudAt(cloud.url, 10_000));
    const job = queue.submit("app", ask);
    await cloud.reached;
    expect(queue.forceClose(job.id)).toBe(true);
    await cloud.hungUp;
    expect(queue.get(job.id, "app")).toMatchObject({ status: "cancelled" });
    expect(records[0]).toMatchObject({ outcome: "cancelled", model: "gpt-oss:120b" });
  });

  it("the caller's cancel aborts the cloud's request", async () => {
    const cloud = await stub();
    cloud.handle(() => undefined);
    const { queue, records } = queueWith(cloudAt(cloud.url, 10_000));
    const job = queue.submit("app", ask);
    await cloud.reached;
    queue.cancel(job.id, "app");
    await cloud.hungUp;
    expect(records[0]).toMatchObject({ outcome: "cancelled", model: "gpt-oss:120b" });
  });

  it("a runner whose signal is aborted rethrows the abort, not a failure", async () => {
    const cloud = await stub();
    cloud.handle(() => undefined);
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    const controller = new AbortController();
    const result: Promise<JobResult> = run(ask, context(controller.signal));
    await cloud.reached;
    controller.abort();
    const error = await result.catch((e: unknown) => e as Error);
    expect(error).toMatchObject({ name: "AbortError" });
  });
});

describe("the word a failed call keeps", () => {
  const MARKER = "ANSWER-kept-nowhere-7a10";
  const SLOW = { type: "string", pattern: "^(a+)+$" };
  const ALMOST = JSON.stringify(`${"a".repeat(40)}!`);

  async function kept(run: Runner, request: JobRequest = ask, meanwhile?: () => Promise<void>): Promise<unknown> {
    const db = openDatabase(":memory:");
    try {
      const records = new Records(db);
      const over = new Promise<void>((resolve) => {
        const queue = new Queue({
          run,
          record: (record) => {
            records.add(record);
            resolve();
          },
        });
        queue.submit("app", request);
      });
      await meanwhile?.();
      await over;
      return db.prepare("SELECT * FROM records").all();
    } finally {
      db.close();
    }
  }

  /** The whole row, so that a column with any other text in it fails the test. */
  function failedRow(reason: FailureReason, calls: number) {
    return {
      id: 1,
      app: "app",
      ticket: 1,
      model: calls === 0 ? null : "gpt-oss:120b",
      calls,
      outcome: "failed",
      reason,
      queued_at: expect.any(Number) as number,
      started_at: expect.any(Number) as number,
      finished_at: expect.any(Number) as number,
      wait_ms: expect.any(Number) as number,
      run_ms: expect.any(Number) as number,
    };
  }

  const answers: [FailureReason, string, number, Handler, JobRequest["format"]?][] = [
    ["quota", "a 429", 1, (_req, res) => refuse(res, 429, `${MARKER}: you have reached your usage limit`)],
    ["cloud-error", "a 500", 1, (_req, res) => refuse(res, 500, `${MARKER} while reading ${PROMPT}`)],
    ["cloud-error", "a 401", 1, (_req, res) => refuse(res, 401, MARKER)],
    ["bad-answer", "an empty body", 1, (_req, res) => res.end()],
    ["bad-answer", "a body that isn't JSON", 1, (_req, res) => res.end(`<html>${MARKER}</html>`)],
    ["bad-answer", "an error in a 200", 1, (_req, res) => refuse(res, 200, MARKER)],
    ["bad-answer", "reasoning and no answer", 1, (_req, res) => reasoned(res)],
    ["bad-answer", "an empty answer", 1, (_req, res) => answer(res, "  ")],
    ["bad-answer", "a body that is only null", 1, (_req, res) => res.end("null")],
    ["wrong-format", "prose twice where JSON was asked", 2, (_req, res) => answer(res, MARKER), "json"],
    ["bad-schema", "a schema nobody can check", 0, (_req, res) => answer(res, MARKER), { type: MARKER }],
    ["slow-schema", "a schema that takes over a second to check", 1, (_req, res) => answer(res, ALMOST), SLOW],
  ];

  function reasoned(res: Parameters<Handler>[1]) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ message: { role: "assistant", thinking: MARKER, content: "" }, done: true }));
  }

  it.each(answers)("is %s for %s", async (reason, _name, calls, handler, format) => {
    const cloud = await stub();
    cloud.handle(handler);
    const run = createRunner({ cloud: cloudAt(cloud.url) });
    await expect(kept(run, { ...ask, ...(format && { format }) })).resolves.toEqual([failedRow(reason, calls)]);
  });

  it("is time-limit when the cloud never answers", async () => {
    const limit = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(limit.signal);
    try {
      const cloud = await stub();
      cloud.handle(() => undefined);
      const run = createRunner({ cloud: cloudAt(cloud.url) });
      const rows = kept(run, ask, async () => {
        await cloud.reached;
        limit.abort(new DOMException("Out of time", "TimeoutError"));
      });
      await expect(rows).resolves.toEqual([failedRow("time-limit", 1)]);
    } finally {
      timeout.mockRestore();
    }
  });

  it("is unreachable when nobody takes the connection", async () => {
    const run = createRunner({ cloud: cloudAt(await deadUrl()) });
    await expect(kept(run)).resolves.toEqual([failedRow("unreachable", 1)]);
  });

  it("is no-key when no key is set", async () => {
    await expect(kept(createRunner({ cloud: undefined }))).resolves.toEqual([failedRow("no-key", 0)]);
  });

  it("is unexpected for a fault of Wicket's own", async () => {
    const run = createRunner({ cloud: cloudAt(await deadUrl()) });
    const faulty: Runner = (request, { signal }) =>
      run(request, {
        signal,
        attempt: () => {
          throw new TypeError(`cannot read ${PROMPT}`);
        },
      });
    await expect(kept(faulty)).resolves.toEqual([failedRow("unexpected", 0)]);
  });
});

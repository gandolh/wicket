import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueue, fetchQueue, fetchRecords, forceClose } from "./api";

const LIMIT_MS = 10_000;

function neverAnswers(_url: string, { signal }: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason as Error));
  });
}

function outcomeOf(request: Promise<unknown>): { name: string } {
  const outcome = { name: "waiting" };
  request.then(
    () => (outcome.name = "answered"),
    (err: unknown) => (outcome.name = (err as Error).name),
  );
  return outcome;
}

describe("a request that gets no answer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", neverAnswers);
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      const clock = new AbortController();
      setTimeout(() => clock.abort(new DOMException("Out of time", "TimeoutError")), ms);
      return clock.signal;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each([
    ["the queue", () => fetchQueue(new AbortController().signal)],
    ["the records", () => fetchRecords(new AbortController().signal)],
    ["Force close", () => forceClose("job-1")],
    ["Clear queue", () => clearQueue()],
  ])("%s ends after ten seconds, with a TimeoutError", async (_name, send) => {
    const outcome = outcomeOf(send());
    await vi.advanceTimersByTimeAsync(LIMIT_MS - 1);
    expect(outcome.name).toBe("waiting");
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome.name).toBe("TimeoutError");
  });

  it("still ends at once, with an AbortError, when the page ends it", async () => {
    const page = new AbortController();
    const outcome = outcomeOf(fetchQueue(page.signal));
    await vi.advanceTimersByTimeAsync(1_000);
    page.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(outcome.name).toBe("AbortError");
  });
});

describe("the records' answer", () => {
  afterEach(() => vi.unstubAllGlobals());

  const failed = {
    id: 1,
    app: "app",
    ticket: 40,
    model: "gpt-oss:120b",
    outcome: "failed",
    reason: "quota",
    queuedAt: 1_000,
    startedAt: 2_000,
    finishedAt: 5_000,
    waitMs: 1_000,
    runMs: 3_000,
  };

  function answerWith(...records: object[]) {
    vi.stubGlobal("fetch", () => Promise.resolve(Response.json({ records, counts: { day: [], week: [] } })));
  }

  it("reads a reason the page doesn't know as none, and keeps every other record", async () => {
    answerWith(failed, { ...failed, id: 2, reason: "a-word-of-tomorrow" }, { ...failed, id: 3, reason: null });
    const { records } = await fetchRecords();
    expect(records).toEqual([failed, { ...failed, id: 2, reason: null }, { ...failed, id: 3, reason: null }]);
  });

  it.each([
    ["an outcome the page doesn't know", { ...failed, outcome: "a-word-of-tomorrow" }],
    ["no reason at all", { ...failed, reason: undefined }],
    ["no ticket", { ...failed, ticket: undefined }],
  ])("is refused whole when a record has %s", async (_name, record) => {
    answerWith(failed, record);
    await expect(fetchRecords()).rejects.toMatchObject({ name: "ZodError" });
  });
});

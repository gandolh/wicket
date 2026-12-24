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

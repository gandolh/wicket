// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./usePolling";

const START = new Date("2026-12-24T08:00:00Z").getTime();
const EVERY_MS = 2_000;

let asked: number[] = [];
let answersAfter: number;
let failure: Error | null;

function load(signal: AbortSignal): Promise<number> {
  asked.push(seconds(new Date()));
  const nth = asked.length;
  const error = failure;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => (error ? reject(error) : resolve(nth)), answersAfter);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("The poll was ended", "AbortError"));
    });
  });
}

function seconds(at: Date | null): number {
  return at ? (at.getTime() - START) / 1_000 : Number.NaN;
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function showTab(visible: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => !visible });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("usePolling", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    asked = [];
    answersAfter = 100;
    failure = null;
    showTab(true);
  });
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(document, "hidden");
    vi.useRealTimers();
  });

  it("keeps showing news when a refresh meets a slow answer", async () => {
    answersAfter = 2_500;
    const { result } = renderHook(() => usePolling(load, EVERY_MS));
    await pass(1_000);
    act(() => result.current.refresh());

    await pass(19_000);
    expect(asked).toEqual([0, 1, 5.5, 10, 14.5, 19]);
    expect(result.current.data).toBe(5);
    expect(seconds(result.current.fetchedAt)).toBe(17);

    await pass(40_000);
    expect(seconds(result.current.fetchedAt)).toBe(57.5);
  });

  it("asks again after a failure, says so, and stops saying so at the next answer", async () => {
    const { result } = renderHook(() => usePolling(load, EVERY_MS));
    await pass(100);
    expect(result.current).toMatchObject({ data: 1, failing: false });

    failure = new DOMException("Out of time", "TimeoutError");
    await pass(2_100);
    expect(result.current).toMatchObject({ data: 1, failing: true });
    expect(seconds(result.current.fetchedAt)).toBe(0.1);

    failure = null;
    await pass(2_100);
    expect(result.current).toMatchObject({ data: 3, failing: false });
    expect(seconds(result.current.fetchedAt)).toBe(4.3);
  });

  it("doesn't call a poll that the next one ended a failure", async () => {
    const { result } = renderHook(() => usePolling(load, EVERY_MS));
    await pass(50);
    act(() => result.current.refresh());
    await pass(50);
    expect(result.current).toMatchObject({ data: null, failing: false });
    await pass(50);
    expect(result.current).toMatchObject({ data: 2, failing: false });
  });

  it("asks nothing while the tab is hidden, and at once when it is back", async () => {
    const { result } = renderHook(() => usePolling(load, EVERY_MS));
    await pass(100);
    showTab(false);
    await pass(60_000);
    act(() => result.current.refresh());
    await pass(100);
    expect(asked).toEqual([0]);

    showTab(true);
    await pass(100);
    expect(asked).toEqual([0, 60.2]);
    expect(result.current.data).toBe(2);
  });

  it("keeps to one look every two seconds after a refresh between two looks", async () => {
    const { result } = renderHook(() => usePolling(load, EVERY_MS));
    await pass(1_000);
    act(() => result.current.refresh());

    await pass(4_200);
    expect(asked).toEqual([0, 1, 3.1, 5.2]);
  });

  it("keeps to one look every two seconds after the tab is left and back between two looks", async () => {
    renderHook(() => usePolling(load, EVERY_MS));
    await pass(500);
    showTab(false);
    await pass(500);
    showTab(true);

    await pass(4_200);
    expect(asked).toEqual([0, 1, 3.1, 5.2]);
  });

  it("asks nothing more once the page is gone", async () => {
    const { unmount } = renderHook(() => usePolling(load, EVERY_MS));
    await pass(50);
    unmount();
    await pass(60_000);
    expect(asked).toEqual([0]);
  });
});

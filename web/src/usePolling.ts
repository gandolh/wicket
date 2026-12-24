import { useCallback, useEffect, useRef, useState } from "react";

export interface Polled<T> {
  data: T | null;
  fetchedAt: Date | null;
  failing: boolean;
  refresh: () => void;
}

export function usePolling<T>(load: (signal: AbortSignal) => Promise<T>, everyMs: number): Polled<T> {
  const [state, setState] = useState<Omit<Polled<T>, "refresh">>({ data: null, fetchedAt: null, failing: false });
  const tickRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;
    let stopped = false;

    const tick = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      controller?.abort();
      const mine = new AbortController();
      controller = mine;
      try {
        const data = await load(mine.signal);
        if (!stopped) setState({ data, fetchedAt: new Date(), failing: false });
      } catch (err) {
        const name = (err as Error).name;
        if (!stopped && name !== "AbortError" && name !== "Unauthorized") setState((s) => ({ ...s, failing: true }));
      }
      const newest = mine === controller;
      if (newest && !stopped && !document.hidden) timer = setTimeout(() => void tick(), everyMs);
    };
    tickRef.current = () => void tick();

    const onVisibility = () => {
      if (!document.hidden) void tick();
      else clearTimeout(timer);
    };
    document.addEventListener("visibilitychange", onVisibility);
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load, everyMs]);

  const refresh = useCallback(() => tickRef.current(), []);
  return { ...state, refresh };
}

export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}

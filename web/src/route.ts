import { useSyncExternalStore } from "react";
import { appBase } from "./base";

export type Page = "queue" | "login" | "account";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function pageOf(pathname: string, base: string = appBase()): Page {
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
  const name = rest.replace(/\/+$/, "");
  return name === "login" ? "login" : name === "account" ? "account" : "queue";
}

export function pathOf(page: Page): string {
  return page === "queue" ? appBase() : `${appBase()}${page}`;
}

export function navigate(page: Page, { replace = false }: { replace?: boolean } = {}): void {
  const path = pathOf(page);
  if (window.location.pathname === path) return;
  if (replace) window.history.replaceState(null, "", path);
  else window.history.pushState(null, "", path);
  for (const listener of listeners) listener();
}

export function usePage(): Page {
  return useSyncExternalStore(subscribe, () => pageOf(window.location.pathname));
}

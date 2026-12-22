import { API_PREFIX, AUTH_ROUTE_PREFIX } from "../config.js";

const GUARDED_PREFIXES: readonly string[] = ["/v1", AUTH_ROUTE_PREFIX];

export function stripApiPrefix(url: string, prefix: string = API_PREFIX): string {
  if (!url.startsWith(prefix)) return url;
  const rest = url.slice(prefix.length);
  if (rest === "") return "/";
  if (rest.startsWith("/")) return rest;
  if (rest.startsWith("?")) return `/${rest}`;
  return url;
}

export function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function pathOf(url: string): string {
  const query = url.indexOf("?");
  return query === -1 ? url : url.slice(0, query);
}

export function guardedPath(url: string, route: string | undefined): string {
  if (route !== undefined && GUARDED_PREFIXES.some((prefix) => isUnder(route, prefix))) return route;
  return pathOf(url);
}

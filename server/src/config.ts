import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { wardClientOptionsFromEnv, type WardClientOptions } from "../vendor/ward/ward-auth.js";
import { AppTokens, TokenConfigError } from "./plugins/app-tokens/tokens.js";

const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));

const ENV_FILE = resolve(REPO_ROOT, ".env");

const DEFAULT_DB_PATH = resolve(REPO_ROOT, "data/wicket.sqlite");

export const WEB_DIST = resolve(REPO_ROOT, "web/dist");

export const API_PREFIX = "/wicket-api";
const PAGE_PATH = "/wicket/";
export const SESSION_COOKIE = "wicket_session";

export const BODY_LIMIT = 1024 * 1024;

export const CONNECTION_TIMEOUT_MS = 35_000;
export const REQUEST_TIMEOUT_MS = 30_000;
export const KEEP_ALIVE_TIMEOUT_MS = 125_000;
export const SHUTDOWN_DELAY_MS = 5_000;

export const AUTH_ROUTE_PREFIX = "/auth";

const WARD_CALLBACK_PATH = `${AUTH_ROUTE_PREFIX}/ward/callback`;

const DEV_ORIGIN = "http://localhost:5179";

const THINK_LEVELS = ["low", "medium", "high"] as const;
type ThinkLevel = (typeof THINK_LEVELS)[number];

export interface CloudSettings {
  url: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
  think?: ThinkLevel;
}

export interface Config {
  host: string;
  port: number;
  dbPath: string | undefined;
  appTokens: AppTokens;
  cloud: CloudSettings | undefined;
  publicOrigin: string;
  apiPrefix: string;
  webBase: string;
  ward: WardClientOptions | undefined;
  trustedProxies: string[];
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional());

const baseUrl = (name: string) =>
  z
    .string()
    .refine((value) => URL.canParse(value) && /^https?:$/.test(new URL(value).protocol), {
      message: `${name} must be an http or https URL, such as https://ollama.com.`,
    })
    .transform((value) => value.replace(/\/+$/, ""));

const seconds = (name: string) =>
  z.coerce
    .number<string>()
    .int()
    .min(1)
    .max(3600, { message: `${name} must be a whole number of seconds, 1 to 3600.` });

const DEFAULTS = {
  cloudUrl: "https://ollama.com",
  cloudModel: "gpt-oss:120b",
  cloudTimeoutSeconds: 120,
} as const;

const envSchema = z.object({
  HOST: optional(z.string()).transform((value) => value ?? "127.0.0.1"),
  PORT: optional(
    z.coerce.number<string>().int().min(1).max(65535, { message: "PORT must be a port number (1-65535)." }),
  ).transform((value) => value ?? 8808),
  WICKET_DB: optional(z.string().trim()),
  OLLAMA_API_KEY: optional(z.string().transform((value) => value.trim())),
  WICKET_CLOUD_URL: optional(baseUrl("WICKET_CLOUD_URL")).transform((value) => value ?? DEFAULTS.cloudUrl),
  WICKET_CLOUD_MODEL: optional(z.string().trim()).transform((value) => value ?? DEFAULTS.cloudModel),
  WICKET_CLOUD_TIMEOUT_SECONDS: optional(seconds("WICKET_CLOUD_TIMEOUT_SECONDS")).transform(
    (value) => value ?? DEFAULTS.cloudTimeoutSeconds,
  ),
  WICKET_CLOUD_THINK: optional(
    z.enum(THINK_LEVELS, { message: `WICKET_CLOUD_THINK must be one of ${THINK_LEVELS.join(", ")}, or unset.` }),
  ),
  PUBLIC_ORIGIN: optional(
    z.string().refine((value) => URL.canParse(value) && new URL(value).origin === value, {
      message: "PUBLIC_ORIGIN must be a bare origin such as https://example.com: no path and no trailing slash.",
    }),
  ).transform((value) => value ?? DEV_ORIGIN),
  WICKET_API_PREFIX: optional(
    z.string().regex(/^\/[^\s?#]*[^/\s?#]$/, {
      message: "WICKET_API_PREFIX must be a path such as /wicket-api: a leading slash and no trailing slash.",
    }),
  ).transform((value) => value ?? API_PREFIX),
  WICKET_BASE: optional(
    z.string().regex(/^\/([^\s?#]*\/)?$/, {
      message: "WICKET_BASE must be a path such as /wicket/: a leading and a trailing slash.",
    }),
  ).transform((value) => value ?? PAGE_PATH),
});

function describeIssue(issue: z.core.$ZodIssue): string {
  const key = String(issue.path[0] ?? "");
  return issue.message.startsWith(key) ? issue.message : `${key}: ${issue.message}`;
}

function wardSettings(
  env: NodeJS.ProcessEnv,
  apiPrefix: string | undefined,
  problems: string[],
): WardClientOptions | undefined {
  let ward: WardClientOptions | undefined;
  try {
    ward = wardClientOptionsFromEnv(env);
  } catch (error) {
    problems.push(
      `${error instanceof Error ? error.message : String(error)}. Set all of them, or leave WARD_OIDC_ISSUER empty for local accounts only.`,
    );
    return undefined;
  }
  if (ward === undefined || apiPrefix === undefined) return ward;
  const expected = `${apiPrefix}${WARD_CALLBACK_PATH}`;
  if (!URL.canParse(ward.redirectUri) || new URL(ward.redirectUri).pathname !== expected) {
    problems.push(
      `WARD_OIDC_REDIRECT_URI must be the callback as the browser reaches it: the page's origin, then ${expected}.`,
    );
  }
  return ward;
}

function trustedProxies(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const problems: string[] = [];
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) problems.push(...parsed.error.issues.map(describeIssue));
  const ward = wardSettings(env, parsed.success ? parsed.data.WICKET_API_PREFIX : undefined, problems);
  let appTokens: AppTokens | undefined;
  try {
    appTokens = AppTokens.parse(env.WICKET_APP_TOKENS);
  } catch (error) {
    if (!(error instanceof TokenConfigError)) throw error;
    problems.push(error.message);
  }
  if (!parsed.success || problems.length > 0 || !appTokens) throw new ConfigError(problems.join("\n"));
  const values = parsed.data;
  return {
    host: values.HOST,
    port: values.PORT,
    dbPath: values.WICKET_DB,
    appTokens,
    cloud: values.OLLAMA_API_KEY
      ? {
          url: values.WICKET_CLOUD_URL,
          model: values.WICKET_CLOUD_MODEL,
          apiKey: values.OLLAMA_API_KEY,
          timeoutMs: values.WICKET_CLOUD_TIMEOUT_SECONDS * 1000,
          ...(values.WICKET_CLOUD_THINK !== undefined ? { think: values.WICKET_CLOUD_THINK } : {}),
        }
      : undefined,
    publicOrigin: values.PUBLIC_ORIGIN,
    apiPrefix: values.WICKET_API_PREFIX,
    webBase: values.WICKET_BASE,
    ward,
    trustedProxies: trustedProxies(env.AUTH_TRUSTED_PROXIES),
  };
}

export function loadEnvFile(path: string = ENV_FILE): string | undefined {
  if (!existsSync(path)) return undefined;
  process.loadEnvFile(path);
  return path;
}

export function resolveDbPath(value: string | undefined): string {
  const path = value?.trim();
  if (path === undefined || path === "") return DEFAULT_DB_PATH;
  return path === ":memory:" ? path : resolve(path);
}

export function liveFormatWanted(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.WICKET_LIVE_FORMAT === "1";
}

export interface SeedConfig {
  username: string | undefined;
  password: string | undefined;
  dbPath: string;
}

export function loadSeedConfig(env: NodeJS.ProcessEnv = process.env): SeedConfig {
  const username = env.SEED_USERNAME?.trim();
  const password = env.SEED_PASSWORD;
  return {
    username: username === undefined || username === "" ? undefined : username,
    password: password === undefined || password === "" ? undefined : password,
    dbPath: resolveDbPath(env.WICKET_DB),
  };
}

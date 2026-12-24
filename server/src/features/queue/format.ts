import { Script } from "node:vm";
import type { Format, Message } from "@wicket/shared";
import { Ajv, type ErrorObject, type ValidateFunction } from "ajv";
import { Ajv2020 } from "ajv/dist/2020.js";

export type CheckedFormat = Exclude<Format, "plain">;

export function isChecked(format: Format | undefined): format is CheckedFormat {
  return format !== undefined && format !== "plain";
}

export class FormatFailure extends Error {
  readonly kind: string;

  constructor(kind: string, message: string) {
    super(message);
    this.kind = kind;
    this.name = "FormatFailure";
  }
}

export type Ask = (messages: Message[], format: CheckedFormat) => Promise<string>;

export async function answerInFormat(format: CheckedFormat, messages: Message[], ask: Ask): Promise<string> {
  const check = checker(format);
  const conversation = [...messages, instruction(format)];
  const first = await ask(conversation, format);
  const firstCheck = check(first);
  if (firstCheck.ok) return firstCheck.text;

  const retry: Message[] = [
    ...conversation,
    { role: "assistant", content: first },
    { role: "user", content: firstCheck.mismatch.retry },
  ];
  const secondCheck = check(await ask(retry, format));
  if (secondCheck.ok) return secondCheck.text;
  throw new FormatFailure("format_mismatch", secondCheck.mismatch.error);
}

const JSON_ONLY = "Answer with JSON only: no prose before or after it, and no Markdown code fences.";

function instruction(format: CheckedFormat): Message {
  const content =
    format === "json"
      ? `${JSON_ONLY} The answer must be a JSON object or array.`
      : `${JSON_ONLY} The answer must match this JSON schema:\n${JSON.stringify(format)}`;
  return { role: "system", content };
}

interface Mismatch {
  retry: string;
  error: string;
}

type Checked = { ok: true; text: string } | { ok: false; mismatch: Mismatch };

const NOT_JSON: Mismatch = {
  retry: "Your answer was not valid JSON. Answer again with JSON only: no prose and no code fences.",
  error: "the model's answer was not valid JSON after one retry",
};

const NOT_OBJECT: Mismatch = {
  retry: "Your answer was JSON but not an object or array. Answer again with a JSON object or array only.",
  error: "the model's answer was not a JSON object or array after one retry",
};

const RETRY_ERRORS = 3;

const PATH_LENGTH = 60;

const FENCE = /^```[^\n`]*\n([\s\S]*?)\n?```$/;

function unfence(answer: string): string {
  const trimmed = answer.trim();
  const inner = FENCE.exec(trimmed)?.[1];
  return inner === undefined ? trimmed : inner.trim();
}

function checker(format: CheckedFormat): (answer: string) => Checked {
  const validate = format === "json" ? undefined : compile(format);
  const names = format === "json" ? new Set<string>() : declaredNames(format);
  return (answer) => {
    let value: unknown;
    try {
      value = JSON.parse(unfence(answer));
    } catch {
      return { ok: false, mismatch: NOT_JSON };
    }
    if (validate === undefined) {
      if (typeof value !== "object" || value === null) return { ok: false, mismatch: NOT_OBJECT };
    } else if (!limited(() => validate(value))) {
      return { ok: false, mismatch: schemaMismatch(validate.errors ?? [], names) };
    }
    return { ok: true, text: JSON.stringify(value) };
  };
}

const CHECK_TIMEOUT_MS = 1000;

const CALL = new Script("run()");

/** Compiling and checking run the app's schema on the server's one thread, so each is stopped after a second. */
function limited<T>(run: () => T): T {
  try {
    return CALL.runInNewContext({ run }, { timeout: CHECK_TIMEOUT_MS, displayErrors: false }) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ERR_SCRIPT_EXECUTION_TIMEOUT") throw error;
    throw new FormatFailure("slow-schema", "checking the answer against the schema took too long");
  }
}

const DRAFT_2020 = /^https:\/\/json-schema\.org\/draft\/2020-12\/schema#?$/;

function compile(schema: Record<string, unknown>): ValidateFunction {
  const { $schema } = schema;
  const Dialect = typeof $schema === "string" && DRAFT_2020.test($schema) ? Ajv2020 : Ajv;
  let validate: ValidateFunction;
  try {
    validate = limited(() => new Dialect({ strict: false, allErrors: true, logger: false }).compile(schema));
  } catch (error) {
    if (error instanceof FormatFailure) throw error;
    throw badSchema();
  }
  // An async schema compiles to a function that returns a promise, which would read as a match.
  if ("$async" in validate) throw badSchema();
  return validate;
}

function badSchema(): FormatFailure {
  return new FormatFailure("bad-schema", "the format is not a JSON schema Wicket can check");
}

function schemaMismatch(errors: ErrorObject[], names: ReadonlySet<string>): Mismatch {
  const named = errors.slice(0, RETRY_ERRORS).map((e) => `${e.instancePath || "the root"} ${e.message ?? e.keyword}`);
  const first = errors[0];
  return {
    retry: `Your answer did not match the JSON schema: ${named.join("; ")}. Answer again with JSON only, matching the schema.`,
    error: first
      ? `the model's answer did not match the schema after one retry: ${where(first, names)} (${first.keyword})`
      : "the model's answer did not match the schema after one retry",
  };
}

function where(error: ErrorObject, names: ReadonlySet<string>): string {
  if (error.instancePath === "") return "the root";
  const segments = error.instancePath.split("/").slice(1);
  const path = segments
    .map((segment) => {
      const name = segment.replace(/~1/g, "/").replace(/~0/g, "~");
      return /^\d+$/.test(name) || names.has(name) ? segment : "*";
    })
    .join("/");
  return `/${path}`.length > PATH_LENGTH ? `/${path.slice(0, PATH_LENGTH - 4)}...` : `/${path}`;
}

function declaredNames(schema: unknown, names = new Set<string>()): Set<string> {
  if (Array.isArray(schema)) {
    for (const item of schema) declaredNames(item, names);
  } else if (typeof schema === "object" && schema !== null) {
    for (const [key, value] of Object.entries(schema)) {
      if (key === "properties" && typeof value === "object" && value !== null && !Array.isArray(value)) {
        for (const name of Object.keys(value)) names.add(name);
      }
      if (key === "required" && Array.isArray(value)) {
        for (const name of value) if (typeof name === "string") names.add(name);
      }
      declaredNames(value, names);
    }
  }
  return names;
}

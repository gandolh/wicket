import type { FailureReason, JobResult, Message } from "@wicket/shared";
import type { CloudSettings } from "../../config.js";
import { answerInFormat, FormatFailure, isChecked, type CheckedFormat } from "./format.js";
import { RunFailure, type Runner } from "./queue.js";

interface ProviderLog {
  error(message: string): void;
}

export interface ProviderOptions {
  cloud: CloudSettings | undefined;
  log?: ProviderLog;
  fetch?: typeof fetch;
}

class ProviderFailure extends Error {
  readonly reason: FailureReason;
  readonly kind: string;

  constructor(reason: FailureReason, kind: string, message: string) {
    super(message);
    this.reason = reason;
    this.kind = kind;
    this.name = "ProviderFailure";
  }
}

const DETAIL_LENGTH = 120;

function cut(text: string, length: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length - 3)}...` : flat;
}

async function chat(
  endpoint: CloudSettings,
  messages: Message[],
  format: CheckedFormat | undefined,
  signal: AbortSignal,
  deadline: AbortSignal,
  doFetch: typeof fetch,
): Promise<string> {
  const combined = AbortSignal.any([signal, deadline]);
  const body = {
    model: endpoint.model,
    messages,
    stream: false,
    ...(format !== undefined ? { format } : {}),
    ...(endpoint.think !== undefined ? { think: endpoint.think } : {}),
  };
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
    authorization: `Bearer ${endpoint.apiKey}`,
  };

  let status: number;
  let raw: string;
  try {
    const res = await doFetch(`${endpoint.url}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: combined,
    });
    status = res.status;
    raw = await res.text();
  } catch (error) {
    if (signal.aborted) throw error;
    if (deadline.aborted) {
      throw new ProviderFailure("time-limit", "timeout", `took longer than ${Math.round(endpoint.timeoutMs / 1000)} s`);
    }
    throw new ProviderFailure("unreachable", "unreachable", "could not be reached");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const errorText =
    typeof parsed === "object" && parsed !== null && typeof (parsed as { error?: unknown }).error === "string"
      ? (parsed as { error: string }).error
      : undefined;
  if (status < 200 || status > 299) {
    throw new ProviderFailure(
      status === 429 ? "quota" : "cloud-error",
      String(status),
      errorText ? `answered ${status}: ${cut(errorText, DETAIL_LENGTH)}` : `answered ${status}`,
    );
  }
  if (parsed === undefined) throw new ProviderFailure("bad-answer", "bad-body", "sent a body that is not JSON");
  if (errorText) {
    throw new ProviderFailure("bad-answer", "error-body", `sent an error: ${cut(errorText, DETAIL_LENGTH)}`);
  }
  const { message } = (parsed ?? {}) as { message?: { content?: unknown; thinking?: unknown } };
  const content = message?.content;
  if (typeof content !== "string" || content.trim() === "") {
    const thinking = message?.thinking;
    if (typeof thinking === "string" && thinking.trim() !== "") {
      throw new ProviderFailure("bad-answer", "thinking-only", "answered with reasoning and no answer");
    }
    throw new ProviderFailure("bad-answer", "empty", "sent an empty answer");
  }
  return content.trim();
}

function providerFailure(error: unknown): ProviderFailure {
  if (error instanceof ProviderFailure) return error;
  return new ProviderFailure("unexpected", "unexpected", "failed unexpectedly");
}

export const NO_KEY_ERROR = "the cloud model can't be asked: OLLAMA_API_KEY is not set";

export function createRunner(options: ProviderOptions): Runner {
  const doFetch = options.fetch ?? fetch;
  const log = options.log ?? { error: () => undefined };
  const { cloud } = options;

  return async (request, { signal, attempt }): Promise<JobResult> => {
    if (!cloud) {
      log.error("a job failed: no OLLAMA_API_KEY");
      throw new RunFailure("no-key", NO_KEY_ERROR);
    }
    const deadline = AbortSignal.timeout(cloud.timeoutMs);
    const ask = (messages: Message[], format: CheckedFormat | undefined): Promise<string> => {
      attempt(cloud.model);
      return chat(cloud, messages, format, signal, deadline, doFetch);
    };
    try {
      const { format } = request;
      const text = isChecked(format)
        ? await answerInFormat(format, request.messages, ask)
        : await ask(request.messages, undefined);
      return { text, model: cloud.model };
    } catch (error) {
      if (signal.aborted) throw error;
      if (error instanceof FormatFailure) {
        log.error(`a job failed (${error.kind})`);
        const reason = error.kind === "bad-schema" || error.kind === "slow-schema" ? error.kind : "wrong-format";
        throw new RunFailure(reason, error.message, { cause: error });
      }
      const { reason, kind, message } = providerFailure(error);
      log.error(`the cloud failed (${kind})`);
      throw new RunFailure(reason, `the cloud model ${message}`, { cause: error });
    }
  };
}

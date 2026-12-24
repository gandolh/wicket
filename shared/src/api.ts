import { z } from "zod";

/**
 * The API contract as zod schemas. The server validates with them and the
 * page parses with them, so the two cannot drift. The words follow the
 * corpus glossary: a job, its ticket, now serving, its position.
 */

/** The roles a chat message may have, as Ollama's chat API takes them. */
export const MESSAGE_ROLES = ["system", "user", "assistant"] as const;

export const messageSchema = z
  .object({
    role: z.enum(MESSAGE_ROLES),
    content: z.string(),
  })
  .strict();
export type Message = z.infer<typeof messageSchema>;

/**
 * The shape the answer must have. `"plain"` (what a missing `format` means) is
 * free text; `"json"` is a JSON object or array; an object is a JSON schema the
 * answer must match. Wicket checks a JSON answer and asks once more when it is
 * wrong; the job fails if the second answer is wrong too.
 */
export const formatSchema = z.union([z.literal("plain"), z.literal("json"), z.record(z.string(), z.unknown())]);
export type Format = z.infer<typeof formatSchema>;

/**
 * `POST /v1/jobs`. Strict: an unknown field (a `model`, a `stream`) is a 400,
 * because callers never choose a model and a silent ignore would hide that.
 */
export const jobRequestSchema = z
  .object({
    messages: z.array(messageSchema).min(1, { message: "send at least one message" }),
    format: formatSchema.optional(),
  })
  .strict();
export type JobRequest = z.infer<typeof jobRequestSchema>;

/** A live job's status. `done`, `failed` and `cancelled` are final. */
export const JOB_STATUSES = ["queued", "running", "done", "failed", "cancelled"] as const;
export const jobStatusSchema = z.enum(JOB_STATUSES);
export type JobStatus = z.infer<typeof jobStatusSchema>;

export const FINAL_STATUSES: ReadonlySet<JobStatus> = new Set(["done", "failed", "cancelled"]);

/**
 * The answer, on a `done` job only: its text and the cloud model that wrote it.
 * For a JSON `format`, `text` is the checked JSON, re-serialised.
 */
export const resultSchema = z.object({
  text: z.string(),
  model: z.string(),
});
export type JobResult = z.infer<typeof resultSchema>;

/** What a caller sees of its job, from `POST`, `GET` and `DELETE`. */
export const jobViewSchema = z.object({
  id: z.string(),
  ticket: z.number().int().positive(),
  nowServing: z.number().int().nonnegative(),
  position: z.number().int().nonnegative(),
  status: jobStatusSchema,
  result: resultSchema.optional(),
  error: z.string().optional(),
});
export type JobView = z.infer<typeof jobViewSchema>;

/**
 * The headers of `POST /v1/jobs`. An app that sends the same key again gets its
 * first ticket. Loose, because a request carries other headers too.
 */
export const jobHeadersSchema = z.looseObject({ "idempotency-key": z.string().min(1).max(100).optional() });

export const jobParamsSchema = z.object({ id: z.string().min(1).max(100) });

/** The longest a `GET` long-polls, in seconds. A larger `wait` is held to this. */
export const MAX_WAIT_SECONDS = 25;

export const jobQuerySchema = z.object({
  wait: z.coerce
    .number<string>()
    .min(0, { message: "wait is a number of seconds, 0 to 25" })
    .transform((value) => Math.min(value, MAX_WAIT_SECONDS))
    .optional(),
});

/** The error codes the API answers with. */
export const ERROR_CODES = [
  "invalid_request",
  "unauthorized",
  "not_found",
  "queue_full",
  "cross_site",
  "internal",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const errorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
});
export type ErrorBody = { code: ErrorCode; message: string };

export const healthResponseSchema = z.object({ ok: z.literal(true) });
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const runningJobSchema = z.object({
  id: z.string(),
  app: z.string(),
  ticket: z.number().int().positive(),
  model: z.string().nullable(),
  startedAt: z.number(),
});
export type RunningJob = z.infer<typeof runningJobSchema>;

export const waitingJobSchema = z.object({
  id: z.string(),
  app: z.string(),
  ticket: z.number().int().positive(),
  queuedAt: z.number(),
});
export type WaitingJob = z.infer<typeof waitingJobSchema>;

/** `GET /v1/queue`. */
export const queueResponseSchema = z.object({
  serverTime: z.number(),
  nowServing: z.number().int().nonnegative(),
  running: runningJobSchema.nullable(),
  waiting: z.array(waitingJobSchema),
});
export type QueueResponse = z.infer<typeof queueResponseSchema>;

/** `POST /v1/queue/running/cancel`: the job to close, the one the page showed. */
export const forceCloseRequestSchema = z.object({ id: z.string().min(1).max(100) }).strict();
export type ForceCloseRequest = z.infer<typeof forceCloseRequestSchema>;

/** Its answer: false when that job doesn't run. */
export const forceCloseResponseSchema = z.object({ closed: z.boolean() });
export type ForceCloseResponse = z.infer<typeof forceCloseResponseSchema>;

/** `POST /v1/queue/clear`: how many waiting jobs were dropped. */
export const clearResponseSchema = z.object({ cleared: z.number().int().nonnegative() });
export type ClearResponse = z.infer<typeof clearResponseSchema>;

export const OUTCOMES = ["ok", "failed", "cancelled"] as const;
export const outcomeSchema = z.enum(OUTCOMES);
export type Outcome = z.infer<typeof outcomeSchema>;

/** Why a call failed, in one word of a closed list. The cloud's own error text can quote a prompt, so it is never kept. */
export const FAILURE_REASONS = [
  "quota",
  "time-limit",
  "unreachable",
  "cloud-error",
  "bad-answer",
  "wrong-format",
  "bad-schema",
  "slow-schema",
  "no-key",
  "unexpected",
] as const;
export const failureReasonSchema = z.enum(FAILURE_REASONS);
export type FailureReason = z.infer<typeof failureReasonSchema>;

export const FAILURE_LABELS: Record<FailureReason, string> = {
  quota: "Quota",
  "time-limit": "Time limit",
  unreachable: "Unreachable",
  "cloud-error": "Cloud error",
  "bad-answer": "Bad answer",
  "wrong-format": "Wrong format",
  "bad-schema": "Bad schema",
  "slow-schema": "Wrong format",
  "no-key": "No key",
  unexpected: "Unexpected",
};

/** One finished job as kept: names and numbers, never text. `reason` is null unless the job failed and its word is known. */
export const recordSchema = z.object({
  id: z.number().int(),
  app: z.string(),
  ticket: z.number().int(),
  model: z.string().nullable(),
  outcome: outcomeSchema,
  reason: failureReasonSchema.nullable(),
  queuedAt: z.number(),
  startedAt: z.number().nullable(),
  finishedAt: z.number(),
  waitMs: z.number(),
  runMs: z.number().nullable(),
});
export type RecordView = z.infer<typeof recordSchema>;

/** Per app, over a window: how many calls, and how they ended. */
export const appCountsSchema = z.object({
  app: z.string(),
  total: z.number().int(),
  ok: z.number().int(),
  failed: z.number().int(),
  cancelled: z.number().int(),
});
export type AppCounts = z.infer<typeof appCountsSchema>;

/** The most records `GET /v1/records` answers with. */
export const MAX_RECORDS = 200;

export const recordsQuerySchema = z.object({
  limit: z.coerce.number<string>().int().min(1).max(MAX_RECORDS).optional(),
});

/** `GET /v1/records`. */
export const recordsResponseSchema = z.object({
  records: z.array(recordSchema),
  counts: z.object({
    day: z.array(appCountsSchema),
    week: z.array(appCountsSchema),
  }),
});
export type RecordsResponse = z.infer<typeof recordsResponseSchema>;

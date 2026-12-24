import { randomUUID } from "node:crypto";
import {
  FINAL_STATUSES,
  type FailureReason,
  type JobRequest,
  type JobResult,
  type JobStatus,
  type JobView,
} from "@wicket/shared";
import type { JobRecord, Outcome } from "../records/index.js";

export interface RunContext {
  signal: AbortSignal;
  attempt(model: string): void;
}

export type Runner = (request: JobRequest, context: RunContext) => Promise<JobResult>;

/** How a runner says why it failed: a sentence for the caller, and the word its record keeps. */
export class RunFailure extends Error {
  readonly reason: FailureReason;

  constructor(reason: FailureReason, message: string, options?: ErrorOptions) {
    super(message, options);
    this.reason = reason;
    this.name = "RunFailure";
  }
}

export class QueueFullError extends Error {
  readonly limit: number;

  constructor(limit: number) {
    super(`${limit} jobs are already waiting`);
    this.limit = limit;
    this.name = "QueueFullError";
  }
}

export class QueueClosedError extends Error {
  constructor() {
    super("the queue is shutting down");
    this.name = "QueueClosedError";
  }
}

export const CANCEL_REASONS = {
  caller: "cancelled by the caller",
  forceClose: "force closed from the queue page",
  clear: "the queue was cleared",
  shutdown: "the server restarted",
} as const;

export interface QueueOptions {
  run: Runner;
  record: (record: JobRecord) => void;
  firstTicket?: number;
  /** Writes a number down before its job joins the line. When it throws, the number isn't given out. */
  keepTicket?: (ticket: number) => void;
  maxWaiting?: number;
  keepFinishedMs?: number;
  now?: () => number;
  onError?: (message: string, error: unknown) => void;
}

interface RunningJob {
  id: string;
  app: string;
  ticket: number;
  model: string | null;
  startedAt: number;
}

interface WaitingJob {
  id: string;
  app: string;
  ticket: number;
  queuedAt: number;
}

export interface QueueSnapshot {
  nowServing: number;
  running: RunningJob | null;
  waiting: WaitingJob[];
}

interface Job {
  id: string;
  app: string;
  ticket: number;
  /** The app's own name for this call, so a repeat of it finds this job. Kept in memory only. */
  key: string | undefined;
  request: JobRequest | undefined;
  status: JobStatus;
  queuedAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  model: string | null;
  calls: number;
  result: JobResult | undefined;
  error: string | undefined;
  controller: AbortController | undefined;
}

const DEFAULT_MAX_WAITING = 200;
const DEFAULT_KEEP_FINISHED_MS = 10 * 60 * 1000;

function failureMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return text.length > 500 ? `${text.slice(0, 497)}...` : text;
}

function failureReason(error: unknown): FailureReason {
  return error instanceof RunFailure ? error.reason : "unexpected";
}

export class Queue {
  private readonly jobs = new Map<string, Job>();
  private readonly waiting: Job[] = [];
  private running: Job | undefined;
  private nextTicket: number;
  private lastServed = 0;
  private closed = false;
  private readonly listeners = new Set<() => void>();
  private readonly run: Runner;
  private readonly record: (record: JobRecord) => void;
  private readonly keepTicket: (ticket: number) => void;
  private readonly maxWaiting: number;
  private readonly keepFinishedMs: number;
  private readonly now: () => number;
  private readonly onError: (message: string, error: unknown) => void;

  constructor(options: QueueOptions) {
    this.run = options.run;
    this.record = options.record;
    this.keepTicket = options.keepTicket ?? (() => undefined);
    this.nextTicket = Math.max(1, options.firstTicket ?? 1);
    this.maxWaiting = options.maxWaiting ?? DEFAULT_MAX_WAITING;
    this.keepFinishedMs = options.keepFinishedMs ?? DEFAULT_KEEP_FINISHED_MS;
    this.now = options.now ?? Date.now;
    this.onError = options.onError ?? (() => undefined);
  }

  submit(app: string, request: JobRequest, key?: string): JobView {
    if (this.closed) throw new QueueClosedError();
    this.sweep();
    const first = key === undefined ? undefined : this.sent(app, key);
    if (first) return this.view(first);
    if (this.waiting.length >= this.maxWaiting) throw new QueueFullError(this.maxWaiting);
    this.keepTicket(this.nextTicket);
    const job: Job = {
      id: randomUUID(),
      app,
      ticket: this.nextTicket++,
      key,
      request,
      status: "queued",
      queuedAt: this.now(),
      startedAt: null,
      finishedAt: null,
      model: null,
      calls: 0,
      result: undefined,
      error: undefined,
      controller: undefined,
    };
    this.jobs.set(job.id, job);
    this.waiting.push(job);
    this.pump();
    this.changed();
    return this.view(job);
  }

  get(id: string, app: string): JobView | undefined {
    this.sweep();
    const job = this.jobs.get(id);
    return job && job.app === app ? this.view(job) : undefined;
  }

  waitForChange(id: string, app: string, ms: number, signal?: AbortSignal): Promise<JobView | undefined> {
    const first = this.get(id, app);
    if (!first || FINAL_STATUSES.has(first.status) || ms <= 0 || signal?.aborted) return Promise.resolve(first);
    const before = signature(first);
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        this.listeners.delete(check);
        signal?.removeEventListener("abort", finish);
        resolve(this.get(id, app));
      };
      const check = () => {
        const current = this.get(id, app);
        if (!current || signature(current) !== before) finish();
      };
      const timer = setTimeout(finish, ms);
      this.listeners.add(check);
      signal?.addEventListener("abort", finish, { once: true });
    });
  }

  cancel(id: string, app: string): JobView | undefined {
    const job = this.jobs.get(id);
    if (!job || job.app !== app) return undefined;
    if (!FINAL_STATUSES.has(job.status)) this.end(job, "cancelled", CANCEL_REASONS.caller);
    return this.view(job);
  }

  /** Only the named job, so a call that started after the page last looked is left alone. */
  forceClose(id: string): boolean {
    const job = this.running;
    if (!job || job.id !== id) return false;
    this.end(job, "cancelled", CANCEL_REASONS.forceClose);
    return true;
  }

  clear(): number {
    const dropped = this.waiting.splice(0);
    for (const job of dropped) this.settle(job, "cancelled", CANCEL_REASONS.clear);
    if (dropped.length > 0) this.changed();
    return dropped.length;
  }

  snapshot(): QueueSnapshot {
    this.sweep();
    const running = this.running;
    return {
      nowServing: this.nowServing(),
      running: running
        ? {
            id: running.id,
            app: running.app,
            ticket: running.ticket,
            model: running.model,
            startedAt: running.startedAt ?? running.queuedAt,
          }
        : null,
      waiting: this.waiting.map((job) => ({ id: job.id, app: job.app, ticket: job.ticket, queuedAt: job.queuedAt })),
    };
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    const dropped = this.waiting.splice(0);
    for (const job of dropped) this.settle(job, "cancelled", CANCEL_REASONS.shutdown);
    if (this.running) this.settle(this.running, "cancelled", CANCEL_REASONS.shutdown);
    this.changed();
  }

  private sent(app: string, key: string): Job | undefined {
    for (const job of this.jobs.values()) {
      if (job.app === app && job.key === key) return job;
    }
    return undefined;
  }

  private nowServing(): number {
    return this.running?.ticket ?? this.lastServed;
  }

  private view(job: Job): JobView {
    const position = job.status === "queued" ? this.waiting.indexOf(job) + 1 : 0;
    return {
      id: job.id,
      ticket: job.ticket,
      nowServing: this.nowServing(),
      position,
      status: job.status,
      ...(job.status === "done" && job.result ? { result: { ...job.result } } : {}),
      ...(job.error !== undefined && (job.status === "failed" || job.status === "cancelled")
        ? { error: job.error }
        : {}),
    };
  }

  private pump(): void {
    if (this.running || this.closed) return;
    const job = this.waiting.shift();
    if (!job) return;
    const { request } = job;
    if (request === undefined) throw new Error(`job ${job.id} reached the front without its request`);
    const controller = new AbortController();
    job.status = "running";
    job.startedAt = this.now();
    job.controller = controller;
    this.running = job;
    this.lastServed = job.ticket;
    void this.execute(job, request, controller.signal);
  }

  private async execute(job: Job, request: JobRequest, signal: AbortSignal): Promise<void> {
    try {
      const result = await this.run(request, {
        signal,
        attempt: (model) => {
          if (job.status !== "running") return;
          job.model = model;
          job.calls += 1;
          this.changed();
        },
      });
      if (job.status !== "running") return;
      job.result = result;
      job.model = result.model;
      this.end(job, "done");
    } catch (error) {
      if (job.status !== "running") return;
      this.end(job, "failed", failureMessage(error), failureReason(error));
    }
  }

  private end(job: Job, status: "done" | "failed" | "cancelled", error?: string, reason?: FailureReason): void {
    const at = this.waiting.indexOf(job);
    if (at !== -1) this.waiting.splice(at, 1);
    this.settle(job, status, error, reason);
    this.pump();
    this.changed();
  }

  private settle(job: Job, status: "done" | "failed" | "cancelled", error?: string, reason?: FailureReason): void {
    const wasRunning = this.running === job;
    job.status = status;
    job.finishedAt = this.now();
    job.error = error;
    job.request = undefined;
    if (wasRunning) {
      this.running = undefined;
      if (status === "cancelled") job.controller?.abort();
    }
    job.controller = undefined;
    const outcome: Outcome = status === "done" ? "ok" : status;
    try {
      this.record({
        app: job.app,
        ticket: job.ticket,
        model: job.model,
        calls: job.calls,
        outcome,
        reason: reason ?? null,
        queuedAt: job.queuedAt,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt,
        waitMs: (job.startedAt ?? job.finishedAt) - job.queuedAt,
        runMs: job.startedAt === null ? null : job.finishedAt - job.startedAt,
      });
    } catch (recordError) {
      this.onError(`could not write the record for ticket ${job.ticket}`, recordError);
    }
  }

  private sweep(): void {
    const cutoff = this.now() - this.keepFinishedMs;
    for (const [id, job] of this.jobs) {
      if (job.finishedAt !== null && job.finishedAt <= cutoff) this.jobs.delete(id);
    }
  }

  private changed(): void {
    for (const listener of [...this.listeners]) listener();
  }
}

function signature(view: JobView): string {
  return `${view.status}|${view.position}|${view.nowServing}`;
}

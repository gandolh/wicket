import type { AppCounts, Outcome } from "@wicket/shared";
import type { Db } from "../../db/open.js";

export type { Outcome };

export interface JobRecord {
  app: string;
  ticket: number;
  model: string | null;
  calls: number;
  outcome: Outcome;
  queuedAt: number;
  startedAt: number | null;
  finishedAt: number;
  waitMs: number;
  runMs: number | null;
}

export interface StoredRecord extends JobRecord {
  id: number;
}

interface Row {
  id: number;
  app: string;
  ticket: number;
  model: string | null;
  calls: number;
  outcome: Outcome;
  queued_at: number;
  started_at: number | null;
  finished_at: number;
  wait_ms: number;
  run_ms: number | null;
}

function fromRow(row: Row): StoredRecord {
  return {
    id: row.id,
    app: row.app,
    ticket: row.ticket,
    model: row.model,
    calls: row.calls,
    outcome: row.outcome,
    queuedAt: row.queued_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    waitMs: row.wait_ms,
    runMs: row.run_ms,
  };
}

export class Records {
  private readonly insert;
  private readonly maxTicketStmt;
  private readonly keepTicketStmt;
  private readonly recentStmt;
  private readonly countsStmt;

  constructor(db: Db) {
    this.insert = db.prepare(
      `INSERT INTO records (app, ticket, model, calls, outcome, queued_at, started_at, finished_at, wait_ms, run_ms)
       VALUES (@app, @ticket, @model, @calls, @outcome, @queuedAt, @startedAt, @finishedAt, @waitMs, @runMs)`,
    );
    this.maxTicketStmt = db.prepare(
      "SELECT COALESCE(MAX(ticket), 0) AS max FROM (SELECT ticket FROM records UNION ALL SELECT ticket FROM last_ticket)",
    );
    this.keepTicketStmt = db.prepare(
      `INSERT INTO last_ticket (one, ticket) VALUES (1, ?)
       ON CONFLICT (one) DO UPDATE SET ticket = excluded.ticket`,
    );
    this.recentStmt = db.prepare("SELECT * FROM records ORDER BY finished_at DESC, id DESC LIMIT ?");
    this.countsStmt = db.prepare(
      `SELECT app,
              COUNT(*) AS total,
              SUM(outcome = 'ok') AS ok,
              SUM(outcome = 'failed') AS failed,
              SUM(outcome = 'cancelled') AS cancelled
         FROM records
        WHERE finished_at >= ?
        GROUP BY app
        ORDER BY app`,
    );
  }

  add(record: JobRecord): void {
    this.insert.run(record);
  }

  keepTicket(ticket: number): void {
    this.keepTicketStmt.run(ticket);
  }

  /** The highest number given out, whether or not its ticket ever ended. */
  maxTicket(): number {
    return (this.maxTicketStmt.get() as { max: number }).max;
  }

  recent(limit: number): StoredRecord[] {
    return (this.recentStmt.all(limit) as Row[]).map(fromRow);
  }

  countsSince(since: number): AppCounts[] {
    return (this.countsStmt.all(since) as AppCounts[]).map((row) => ({
      app: row.app,
      total: row.total,
      ok: row.ok ?? 0,
      failed: row.failed ?? 0,
      cancelled: row.cancelled ?? 0,
    }));
  }
}

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import { Records } from "../features/records/index.js";
import { MIGRATIONS, openDatabase } from "./open.js";

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("the schema", () => {
  it("drops the provider column from a database made before Wicket was cloud only, keeping its records", () => {
    const dir = mkdtempSync(join(tmpdir(), "wicket-db-"));
    dirs.push(dir);
    const path = join(dir, "wicket.sqlite");

    const old = new Database(path);
    old.exec(MIGRATIONS[0]!);
    old.pragma("user_version = 1");
    old
      .prepare(
        `INSERT INTO records (app, ticket, model, provider, outcome, queued_at, started_at, finished_at, wait_ms, run_ms)
         VALUES ('just-a-bot', 7, 'gemma3:1b', 'backup', 'ok', 1, 2, 3, 1, 1)`,
      )
      .run();
    old.close();

    const db = openDatabase(path);
    const columns = (db.prepare("PRAGMA table_info(records)").all() as { name: string }[]).map((c) => c.name);
    expect(columns).not.toContain("provider");
    expect(db.pragma("user_version", { simple: true })).toBe(MIGRATIONS.length);
    expect(db.prepare("SELECT app, ticket, outcome FROM records").all()).toEqual([
      { app: "just-a-bot", ticket: 7, outcome: "ok" },
    ]);
    db.close();
  });

  it("adds the last ticket to a database at schema 3, keeping its records, and opens it again as it is", () => {
    const dir = mkdtempSync(join(tmpdir(), "wicket-db-"));
    dirs.push(dir);
    const path = join(dir, "wicket.sqlite");

    const old = new Database(path);
    for (const migration of MIGRATIONS.slice(0, 3)) old.exec(migration);
    old.pragma("user_version = 3");
    old
      .prepare(
        `INSERT INTO records (app, ticket, model, calls, outcome, queued_at, started_at, finished_at, wait_ms, run_ms)
         VALUES ('just-a-bot', 7, 'gpt-oss:120b', 1, 'ok', 1, 2, 3, 1, 1)`,
      )
      .run();
    old.close();

    const first = openDatabase(path);
    expect(new Records(first).maxTicket()).toBe(7);
    new Records(first).keepTicket(12);
    first.close();

    const db = openDatabase(path);
    expect(db.pragma("user_version", { simple: true })).toBe(MIGRATIONS.length);
    expect(new Records(db).maxTicket()).toBe(12);
    expect(db.prepare("SELECT * FROM last_ticket").all()).toEqual([{ one: 1, ticket: 12 }]);
    expect(db.prepare("SELECT app, ticket, calls FROM records").all()).toEqual([
      { app: "just-a-bot", ticket: 7, calls: 1 },
    ]);
    db.close();
  });

  it("counts one call for every older record that reached the model, and none for the rest", () => {
    const dir = mkdtempSync(join(tmpdir(), "wicket-db-"));
    dirs.push(dir);
    const path = join(dir, "wicket.sqlite");

    const old = new Database(path);
    for (const migration of MIGRATIONS.slice(0, 2)) old.exec(migration);
    old.pragma("user_version = 2");
    const insert = old.prepare(
      `INSERT INTO records (app, ticket, model, outcome, queued_at, started_at, finished_at, wait_ms, run_ms)
       VALUES ('ro-housing', ?, ?, ?, 1, ?, 3, 1, ?)`,
    );
    insert.run(1, "gpt-oss:120b", "ok", 2, 1);
    insert.run(2, null, "cancelled", null, null);
    old.close();

    const db = openDatabase(path);
    expect(db.pragma("user_version", { simple: true })).toBe(MIGRATIONS.length);
    expect(db.prepare("SELECT ticket, calls FROM records ORDER BY ticket").all()).toEqual([
      { ticket: 1, calls: 1 },
      { ticket: 2, calls: 0 },
    ]);
    db.close();
  });

  describe("the reason of a failed call", () => {
    function atSchema4(fill?: (old: Database.Database) => void): string {
      const dir = mkdtempSync(join(tmpdir(), "wicket-db-"));
      dirs.push(dir);
      const path = join(dir, "wicket.sqlite");
      const old = new Database(path);
      for (const migration of MIGRATIONS.slice(0, 4)) old.exec(migration);
      old.pragma("user_version = 4");
      fill?.(old);
      old.close();
      return path;
    }

    function addFailed(db: Database.Database, ticket: number) {
      db.prepare(
        `INSERT INTO records (app, ticket, model, calls, outcome, queued_at, started_at, finished_at, wait_ms, run_ms)
         VALUES ('just-a-bot', ?, 'gpt-oss:120b', 1, 'failed', 1, 2, ?, 1, 1)`,
      ).run(ticket, ticket);
    }

    const failed = { app: "app", model: null, calls: 0, outcome: "failed", startedAt: null, runMs: null } as const;
    const timed = { queuedAt: 1, finishedAt: 100, waitMs: 99 };

    function reasons(path: string): [number, string, string | null][] {
      const db = openDatabase(path);
      try {
        return new Records(db).recent(10).map((r) => [r.ticket, r.outcome, r.reason]);
      } finally {
        db.close();
      }
    }

    function addAndClose(path: string) {
      const db = openDatabase(path);
      expect(db.pragma("user_version", { simple: true })).toBe(5);
      new Records(db).add({ ...failed, ...timed, ticket: 50, reason: "quota" });
      db.close();
    }

    it("is empty for a failure kept before it had one, and kept for the next", () => {
      const path = atSchema4((old) => addFailed(old, 7));
      addAndClose(path);
      expect(reasons(path)).toEqual([
        [50, "failed", "quota"],
        [7, "failed", null],
      ]);
    });

    it("is added to a database at schema 4 with nothing in it", () => {
      const path = atSchema4();
      addAndClose(path);
      expect(reasons(path)).toEqual([[50, "failed", "quota"]]);
    });

    it("keeps the words of a database that has the column and was set back to schema 4", () => {
      const path = atSchema4((old) => {
        old.exec("ALTER TABLE records ADD COLUMN reason TEXT");
        addFailed(old, 7);
        old.exec("UPDATE records SET reason = 'time-limit'");
        addFailed(old, 8);
      });
      addAndClose(path);
      expect(reasons(path)).toEqual([
        [50, "failed", "quota"],
        [8, "failed", null],
        [7, "failed", "time-limit"],
      ]);
    });
  });
});

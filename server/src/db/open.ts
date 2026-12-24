import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";

export type Db = Database.Database;

const ADD_REASON = `
  ALTER TABLE records ADD COLUMN reason TEXT;
  `;

export const MIGRATIONS: string[] = [
  `
  CREATE TABLE records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    app TEXT NOT NULL,
    ticket INTEGER NOT NULL,
    model TEXT,
    provider TEXT CHECK (provider IN ('cloud', 'backup')),
    outcome TEXT NOT NULL CHECK (outcome IN ('ok', 'failed', 'cancelled')),
    queued_at INTEGER NOT NULL,
    started_at INTEGER,
    finished_at INTEGER NOT NULL,
    wait_ms INTEGER NOT NULL,
    run_ms INTEGER
  );
  CREATE INDEX records_by_finished ON records (finished_at);
  `,
  `
  ALTER TABLE records DROP COLUMN provider;
  `,
  `
  ALTER TABLE records ADD COLUMN calls INTEGER NOT NULL DEFAULT 0;
  UPDATE records SET calls = 1 WHERE model IS NOT NULL;
  `,
  `
  CREATE TABLE last_ticket (
    one INTEGER PRIMARY KEY CHECK (one = 1),
    ticket INTEGER NOT NULL
  );
  `,
  ADD_REASON,
];

function hasReason(db: Db): boolean {
  return (db.pragma("table_info(records)") as { name: string }[]).some((column) => column.name === "reason");
}

function migrate(db: Db): void {
  const current = db.pragma("user_version", { simple: true }) as number;
  if (current > MIGRATIONS.length) {
    throw new Error(`the database is at schema ${current}, newer than this server knows (${MIGRATIONS.length})`);
  }
  for (const [version, migration] of MIGRATIONS.entries()) {
    if (version < current) continue;
    db.transaction(() => {
      // Setting user_version back to 4 lets the server before this column run. The column is still there on the way up.
      if (migration !== ADD_REASON || !hasReason(db)) db.exec(migration);
      db.pragma(`user_version = ${version + 1}`);
    })();
  }
}

export function openDatabase(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  // A ticket number that was given out must still be there after a power cut, not only after a kill.
  db.pragma("synchronous = FULL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

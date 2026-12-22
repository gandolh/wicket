# Task 36: a ticket number survives a kill

**Depends on:** none. The last of the three from task 33: it costs the least.

**Builder:** Sonnet: one table with one row.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by [task 33](../done/33-a-checked-model-of-the-queue.md), which checked the queue in every order of its
steps and replayed what broke.

## Context

[The contract](../../wiki/api.md) says that a ticket number is never given out again, "even across restarts". A number
reaches the database only with its ticket's record, when the ticket ends. A normal restart ends every ticket first, so
the promise holds. When the process is killed or the machine dies, the tickets that were out leave no trace, and the next
start gives out their numbers again.

**What it costs:** two people can hold number 14 on one day. No answer goes to the wrong app, because an app asks by id
and an old id is a 404. The replay shows that too.

The path is `Queue.today-killed.cfg` in the [verify-queue skill](../../../.claude/skills/verify-queue/SKILL.md). The fix
below holds in the model with every other rule (`Queue.fixed-killed.cfg`), and it turned the replay green on a copy of
the code.

## Decisions

All settled. None is open.

- **The last number given out is written down in `submit`,** before the job joins the line: one table, `last_ticket`,
  with one row, in a fourth migration. The first ticket after a start is the higher of that row and the records' highest
  number, plus one.
- **A number that can't be written isn't given out.** The POST fails with the contract's 500, and nothing joins the line.
- **Only the number is stored.** No app, no time, no text.
- **Rejected:** starting 202 numbers higher after each start, which needs no table and makes every restart show; and
  correcting the sentence in the contract, which costs less and leaves the two people with number 14.

## Files you OWN

- `server/src/db/open.ts` (the migration), `server/src/features/records/store.ts`, `server/src/app.ts`,
  `server/src/features/queue/queue.ts` (`QueueOptions`, `submit`), and their tests
- `server/src/features/queue/queue.replay.test.ts`: only `.fails`
- `.claude/skills/verify-queue/`, `corpus/`

## Files you must NOT touch

- The `records` table

## What to do

1. Add the migration, and the read and the write in `Records`.
2. Hand the write to `Queue` as an option, and call it in `submit` before anything changes.
3. Tests: the migration on a database at schema 3 keeps its records; a write that throws leaves no ticket behind.
4. Follow "When a finding is fixed" in the skill for `Queue.today-killed.cfg`.

## Acceptance

- "doesn't give out a ticket number again" in `queue.replay.test.ts` loses its `.fails` and passes.
- `npm run check` exits 0, and `check-models.mjs run` gives the recorded result for every config.

## Owner steps

- After: `node cli.ts wicket server` from vps-deploy. The database moves to schema 4, and the server before this one
  refuses to open it. Copy the database file first if you want to be able to go back.

## Outcome (2026-12-22)

Built as written; the commit's subject ends in `(brief 36)`. A fourth migration adds `last_ticket`, `Queue.submit` writes the number through the `keepTicket` option before anything changes, and `Records.maxTicket()` reads the higher of that row and the records. One addition: `openDatabase` sets `synchronous = FULL`, because SQLite's default in WAL mode can lose the last commits at a power cut. The replay passes without `.fails`. The model's `today` configs hold the fixed value, and `Queue.numbers-kept-at-the-end.cfg` keeps the old one.

# Task 42: Two more failures are kept under the right word

**Depends on:** 41, so an open page can read the new word.

**Builder:** Opus: a word in a closed list that goes from the runner to the database, in a file the checked model
covers.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

Two kinds of failed call are recorded under the wrong word. A call whose schema took too long to check is kept as a
wrong
format, though the model may have answered right. A cloud answer that is only `null` is kept as an unexpected fault of
Wicket's
own. A record is kept for good, so each day adds rows that can't be told apart later.

- `server/src/features/queue/runner.ts:141` gives every format failure but `bad-schema` the word `wrong-format`. The
  kind
  `slow-schema` came later (`server/src/features/queue/format.ts:109`) and falls under it.
- `server/src/features/queue/runner.ts:97` reads `.message` of the parsed body. `null` throws there, before the check
  that would
  call it a bad answer, so it ends as `unexpected` at line 111.

Seen by the builders of the schema's time limit and of brief 38. Read in the code, not run.

## Decisions

All settled. None is open.

- **A new word `slow-schema`** in `FAILURE_REASONS` (`shared/src/api.ts:152`), the name that the log already uses.
- **The page still says "Wrong format" for it.** Its label in `FAILURE_LABELS` is that text for now, so nobody sees a
  difference. 43 gives it a text of its own once that is drawn. The word is
  recorded now because a kept row can't be corrected afterwards.
- **A body of `null` is an empty answer:** `bad-answer`, with the message that is there already for it ("sent an empty
  answer",
  `server/src/features/queue/runner.ts:104`). The page then says "Bad answer", as for the other empty answers.
- **The caller's text for a slow schema and the log's line don't change.**
- **Stored data stays as it is.** Rows kept before stay `wrong-format` and `unexpected`: nothing in them says which
  they were.
  There is no migration, because the column has no `CHECK` (decided in brief 38).

## Files you OWN

- `server/src/features/queue/runner.ts`, `server/src/features/queue/runner.test.ts`
- `shared/src/api.ts` and `web/src/QueueView.test.tsx`
- `corpus/wiki/api.md`, `corpus/wiki/decisions-server.md` (the list of words)
- `.claude/skills/verify-queue/model.json`, only through its `sync`

## Files you must NOT touch

- `server/src/features/queue/format.ts`, `server/src/features/records/store.ts`, `server/src/db/open.ts`

## What to do

1. Run the checked model before the change, as `.claude/skills/verify-queue/SKILL.md` says.
2. Two failing rows in the table of `server/src/features/queue/runner.test.ts` that reads the whole kept row back: a
   schema that
   runs past its second, and
   a body of `null`. `server/src/features/queue/format.test.ts:205` has a schema that takes that long.
3. The two changes, the word and its label.
4. `corpus/wiki/api.md` says that `wrong-format` covers a schema stopped at its limit: correct it.
5. Run the model and the replay again, then `sync`.

## Acceptance

- The two rows are kept as `slow-schema` and `bad-answer`, and the other rows of that table pass unchanged.
- On a throwaway database with failed rows from before, those rows are the same after the new server has run and kept
  two more.
- Recent calls shows "Failed Wrong format" for the slow schema, as today.
- Every config of the model gives its recorded result, and `server/src/features/queue/queue.replay.test.ts` passes
  unchanged.
- `npm run check` exits 0.

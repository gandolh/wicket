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

## Outcome (2026-12-24)

A call whose schema is stopped at its time limit is kept as `slow-schema`, and a cloud body of `null` as `bad-answer`,
with "the cloud model sent an empty answer" for the caller and `empty` in the log. `FAILURE_LABELS` says "Wrong format"
for the new word until task 43's drawing. The caller's text and the log's line for a slow schema are as before. No
migration, and no stored row is touched.

Tests, each seen to fail first: the two rows in the table of `runner.test.ts` that reads the whole kept row back, and
the label in `QueueView.test.tsx`. One more row there holds the caller's text for `null`. The row for the slow schema
takes its real second, as the one in `format.test.ts` does, because the limit is the engine's own and no test clock
moves it. Four rules were broken once each and a test failed for each: `null` not guarded, `slow-schema` under
`wrong-format`, `bad-schema` under another word, and a label of its own for the new word.

Walked with a stand-in cloud on a throwaway database that the server before had filled:

| Kept by | Slow schema | `null` |
|---|---|---|
| the server before | `wrong-format` | `unexpected` |
| this one | `slow-schema` | `bad-answer` |

The six rows from before are the same in every column after the new server ran and kept two more. Recent calls says
"Failed Wrong format" for both slow schemas, at 1280 and at 390 px. A page of task 41 that stayed open while the server
was changed kept its list and said "Failed" alone for the new word.

A page loaded before task 41 doesn't know the word and has no fallback. When 41 and 42 go out in one deploy, such a page
stops showing new calls after the first slow schema, until it is reloaded.

The checked model gave every recorded result before and after, the replay passes unchanged, and `npm run check` exits 0.
Not run: Safari, Firefox, the image build.

Owner step: `node cli.ts wicket all` from vps-deploy.

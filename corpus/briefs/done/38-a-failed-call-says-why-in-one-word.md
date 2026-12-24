# Task 38: A failed call says why, in one fixed word

**Drawing:** design/38-a-failed-call-says-why-in-one-word/, approved 2026-12-23. Where a number here and the drawing
differ, the drawing wins.

**Depends on:** none. Task 37 changes how the page asks for its data, and this one changes what a row shows. They
share no file.

**Builder:** Opus: a closed list that runs from the runner through the queue and the database to the page, and a
decision about records to keep.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by the third improvements sweep over the estate's repos. The code was read again before filing. Line
numbers are from that day.

## Context

Recent calls says "Failed" and never why (`OUTCOME_LABEL`, `web/src/QueueView.tsx:8`, shown at lines 206 and 220). The
reason exists for a moment: the runner knows a kind for every failure (`server/src/features/queue/runner.ts:69-106`),
and writes it to the container's log in a line without a ticket number, "the cloud failed (429)" (`runner.ts:139`).
The queue then keeps only a sentence for the caller (`server/src/features/queue/queue.ts:286`), and the record keeps
the outcome alone (`server/src/features/records/store.ts:62-63`). So a day with ten failed calls shows ten times
"Failed", and whether the quota ran out or the cloud was down can only be read in the container.

The owner's call of 2026-12-23: each failed call carries one fixed word.

The decision "Records hold counts and timings, never text" (`corpus/wiki/decisions.md`, 2026-11-04) still holds. A
word from a fixed list is a name, like the outcome. The cloud's own error text can quote a prompt, and it is never
kept.

**Drawn:** Recent calls with three failed rows that show different words, at 1280 and at 390. The owner approved the
word beside "Failed", not in a column of its own. The words in the pictures were placed by hand and don't match what
failed: the table below decides which word a failure gets.

## Decisions

All settled. None is open.

All settled. None is open.

- **The list, in `shared/src/api.ts` beside `OUTCOMES`:**

  | Stored | Shown | When |
  |---|---|---|
  | `quota` | Quota | the cloud answered 429 |
  | `time-limit` | Time limit | the cloud took longer than the limit |
  | `unreachable` | Unreachable | the cloud could not be reached |
  | `cloud-error` | Cloud error | the cloud answered another status outside 200 to 299 |
  | `bad-answer` | Bad answer | a body that is not JSON, an error in the body, reasoning without an answer, or an
empty answer |
  | `wrong-format` | Wrong format | the answer didn't match the asked format after the second try |
  | `bad-schema` | Bad schema | the caller's format is not a JSON schema Wicket can check |
  | `no-key` | No key | no `OLLAMA_API_KEY` is set |
  | `unexpected` | Unexpected | anything else |

- **The runner's error carries the word.** One error class with a `reason` from the list takes the place of the plain
  `Error` thrown at `runner.ts:119`, `:136` and `:140`. Its message for the caller stays word for word.
- **The queue passes it on.** A failure without the word is `unexpected`. A cancelled or finished call has none.
- **A new column `reason TEXT`,** empty for every row that isn't a failure and for the failures kept before this task.
  No `CHECK` on it: the list will grow, and SQLite can't change a `CHECK` without rebuilding the table.
- **A stored value that the list doesn't know is read as no word,** so an older build never stops at a newer row.
- **`GET /v1/records` gives `reason`,** a word from the list or `null`.
- **Recent calls shows the word after "Failed",** in the ink of secondary text and in regular weight: "Failed" stays
  bold and red. A failure without a word shows "Failed" alone. The same holds in the list for narrow screens.
- **The counts per app don't change.** They count failures, not kinds.
- **The container's log and the answer to the caller don't change.**

## Files you OWN

- `shared/src/api.ts` and its test
- `server/src/features/queue/runner.ts`, `server/src/features/queue/queue.ts`, `server/src/features/records/store.ts`,
  `server/src/db/open.ts`, `server/src/app.ts` (where the record is made) and their tests
- `web/src/QueueView.tsx` and its test
- `corpus/wiki/api.md`, `corpus/wiki/decisions-server.md` (the list and the column, with the reason why no `CHECK`)

## Files you must NOT touch

- `web/src/usePolling.ts`, `web/src/api.ts`
- `corpus/wiki/decisions.md`: the decision about records stands as it is written

## What to do

1. Add the list and the two labels' table to `shared/src/api.ts`, and `reason` to the record's schema.
2. Write the failing tests: one per row of the table in the runner's test, with a made-up cloud, and one in the
   records' test for a row kept before the column existed.
3. Carry the word from the runner through the queue into the record, and add the migration.
4. Show it in both forms of Recent calls.
5. Add the list to the wiki pages.

## Acceptance

- A made-up cloud that answers 429, never answers, refuses the connection, answers 500, answers with an empty body and
  answers in the wrong format twice gives six records with the six words of the table.
- A database from before this task opens, and its failed rows show "Failed" alone.
- No record holds any text of the cloud's answer or of the request. The test reads the row back and compares it with
  the list.
- The page looks like the drawing at 1280 and at 390. The builder's screenshots lie beside the drawing's pictures in
  the outcome note.
- The repo's check exits 0. Deploy step: `all`, the owner's.

## Outcome (2026-12-24)

Built as decided; the commit's subject ends in `(brief 38)`. The runner throws a `RunFailure` with the word, the queue
passes it on, and the record keeps it in a new `reason` column (schema 5). The container's log and the caller's answer
read as before.

Walked in Chromium with a stand-in cloud, on a database the build before had filled:

| The cloud | The row says |
|---|---|
| answers 429 | Failed Quota |
| never answers | Failed Time limit |
| drops the connection | Failed Unreachable |
| answers 500 | Failed Cloud error |
| sends an empty answer | Failed Bad answer |
| answers in the wrong format twice | Failed Wrong format |
| (the four failures kept before) | Failed |

**Beside the drawing** (`design/38-a-failed-call-says-why-in-one-word/`, `proposed-1280.webp` and `proposed-390.webp`): the
same seven calls were made again and laid next to it. The word, its ink, its weight and its place are the same at both
widths. At 1280 the columns stand up to 10 px further right, because the last cell gave up unused padding. The
builder's pictures were looked at and not kept in the repo.

**One thing the drawing doesn't show:** its calls all took "0 s". With yesterday's rows or a call of "2 min 00 s" the
table has no room for a longer outcome, and at 1280 it ran 6 px out of its card with "Wrong format". So the word goes
under "Failed", in the same cell, where it doesn't fit beside it. With the walk's rows nothing runs over from 320 to
1400 px.

**Going back:** the server before this one refuses a database at schema 5. With `user_version` set back to 4 it runs and
writes, and the next upgrade finds the column and its words still there. Both were run.

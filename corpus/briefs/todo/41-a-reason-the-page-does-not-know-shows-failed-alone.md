# Task 41: A reason the page doesn't know shows Failed alone

**Depends on:** none.

**Builder:** Sonnet: one lenient field in the page's own parse, and its test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

A queue page that is open during a deploy can lose its whole list of calls. When the server's list of failure words
grows, the
page that was loaded before refuses the answer with the new word in it, and shows old records until somebody reloads.

`fetchRecords` (`web/src/api.ts:56-58`) parses the answer with `recordsResponseSchema`, and `recordSchema`
(`shared/src/api.ts:179-191`) takes only a word from `FAILURE_REASONS`. One unknown word fails all fifty records. Seen
by the
builder of brief 38. The server is already lenient on its side: a stored word that it doesn't know is read as no word
(`knownReason`, `server/src/features/records/store.ts:40`).

## Decisions

All settled. None is open.

- **The page reads an unknown word as `null`,** as the server does. Recent calls then shows "Failed" alone for that
  row, which
  is what it shows today for a failure without a word. Nothing new is drawn.
- **Only the page's parse is lenient.** The shared `recordSchema` stays strict, because the server answers with it and
  must not
  send a word that isn't on the list.
- **Only `reason` is lenient.** An unknown outcome or a missing field still fails the answer, as today.
- **It helps pages loaded from this version on.** A page that is open during this deploy keeps the fault until its
  next reload.
- **Stored data stays as it is:** no record is read or written differently on the server.

## Files you OWN

- `web/src/api.ts`, `web/src/api.test.ts`
- `.claude/skills/verify-queue/model.json`, only through its `sync`

## Files you must NOT touch

- `shared/src/api.ts`, the server, `web/src/QueueView.tsx`

## What to do

1. Write the test: an answer with one known word, one unknown word and one `null`. See the whole answer refused.
2. Make the page's own version of the record schema, with `reason` caught as `null`.
3. `web/src/api.ts` is covered by the checked model of the queue: follow "When you change the code" in
   `.claude/skills/verify-queue/SKILL.md`, run the model and the replay, then `sync`.

## Acceptance

- The answer above gives three records: the known word, `null` and `null`.
- An answer with an unknown outcome is still refused.
- In a browser with a stand-in server that sends an unknown word, the row says "Failed" alone and the other rows are
  there.
- Every config of the model gives its recorded result, and `server/src/features/queue/queue.replay.test.ts` passes
  unchanged.
- `npm run check` exits 0.

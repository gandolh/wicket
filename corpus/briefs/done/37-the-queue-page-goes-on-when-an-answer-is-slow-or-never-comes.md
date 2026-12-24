# Task 37: The queue page goes on when an answer is slow or never comes

**Depends on:** none.

**Builder:** Sonnet: two small changes and their tests. Both were tried in a copy.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by the third improvements sweep over the estate's repos. The code was read again before filing. Line
numbers are from that day.

## Context

The queue page asks the API for news every 2 seconds. When an answer is slow or never comes, the page can stop for
good, and nothing on it says so. That is when somebody opens it to force close a stuck call.

Both faults were run on 2026-12-23 in Chromium, on the built page and server:

- **An answer that takes longer than 2 seconds can freeze the page.** Confirm Force close or Clear queue while a poll
  is on its way, or come back to the tab, and the page asks again at once. That ends the old poll. But the old one
  still sets its own timer (`web/src/usePolling.ts:31`). Two seconds later the timer ends the new poll, which sets a
  timer too, and so on. With answers that take 2.5 s, "Updated" stood still for 14 s in 5 of 5 runs, and in a longer
  run for all of the 26 s that were watched, with 16 requests sent in that run. No banner shows, because an ended poll
  doesn't count as a failure.
- **An answer that never comes stops the page.** No request has a time limit (`web/src/api.ts:35`), and the next poll
  waits for the last one. After 30 s "Updated" was still the old time, the banner "Wicket's API isn't answering"
  didn't show, and Elapsed counted on to 34 s. A confirmed Force close stays at "Working…" with Cancel disabled, so
  only a reload helps.

No test covers `usePolling`. With the line that sets the next timer switched off, or with `failing` always false, all
74 web tests still pass.

## Decisions

All settled. None is open.

- **Only the newest poll sets the next timer.** `tick` keeps its own `AbortController` in a constant and compares it
  with the shared variable before it sets the timer.
- **Every request of the page gets 10 seconds,** in the one function that sends them (`request` in `web/src/api.ts`):
  `AbortSignal.timeout(10_000)`, joined with the caller's signal by `AbortSignal.any`. Every browser has had both
  since March 2024.
- **Running out of time is a failure like any other.** The error's name is `TimeoutError`, so `usePolling` shows
  today's banner and asks again. An order shows today's "That didn't work. Wicket may be down; try again." and the
  page looks again at once, so it shows whether the order arrived.
- **No new words and no new look.**
- **The model of the queue needs its look, not a change.** `web/src/api.ts` is on its list, and an answer that gets
  lost is already a step in it.

## Files you OWN

- `web/src/usePolling.ts`, a new `web/src/usePolling.test.tsx`
- `web/src/api.ts`, a new `web/src/api.test.ts`
- `.claude/skills/verify-queue/model.json`, only by the `sync` command
- `corpus/log.md`

## Files you must NOT touch

- `web/src/QueuePage.tsx`, `web/src/components/ui/ConfirmDialog.tsx`, the server

## What to do

1. Write the tests first. `usePolling` under jsdom, as in `web/src/lib/theme.test.tsx`, with fake timers and answers
   that take 2.5 s: call `refresh` 1 s after the start, let a minute pass, and there is data. Also: a failed poll sets
   `failing` and the next one clears it, and a hidden tab asks nothing.
2. `api.ts` with a stand-in `fetch` that never answers and a stand-in `AbortSignal.timeout`: a read and an order both
   end with a `TimeoutError`, and the caller's own abort still ends as an `AbortError`.
3. Make the two changes.
4. Follow "When you change the code" in the verify-queue skill for `web/src/api.ts`: run the model and the replay,
   then `sync`.

## Acceptance

- The new tests fail on today's code and pass after.
- With the API hanging, the banner shows after about 10 seconds, and a confirmed Force close closes its dialog with
  the message.
- `npm run check` exits 0. Deploy step: the web build only, the owner's.

## Outcome (2026-12-24)

Built as written; the commit's subject ends in `(brief 37)`. `usePolling` lets only the newest poll set the next timer,
and `request` in `web/src/api.ts` gives every request 10 seconds. The tests move their own clock, so none waits out the
limit.

Walked in Chromium on the built page, with a stand-in between the page and the server that held answers back:

| The API | What the page did |
|---|---|
| answers after 2.5 s, and the tab comes back in the middle of a poll | "Updated" moved on 3 times in 14 s, with 5 polls and no banner |
| stops answering | the banner showed after 10.9 s |
| doesn't answer a confirmed Force close | the dialog closed after 10.4 s, with "That didn’t work. Wicket may be down; try again." |
| answers again | the banner left at the next answer, after 11.9 s: the poll that was out ran to its limit first |
| sends half an answer and stops | the banner showed after 11.9 s |

The model of the queue didn't change: every config gave its recorded result, and `sync` recorded the new file. Safari and
Firefox were not walked.

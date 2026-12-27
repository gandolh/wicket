# Task 47: A refresh between two looks is held by a test

**Depends on:** none.

**Builder:** Sonnet: two tests beside five that are there.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

One line keeps the queue page from asking twice as often after every refresh, and no test holds it. Someone who tidies
the hook could take it out, and every check would still pass.

It is `clearTimeout(timer)` at the start of `tick` (`web/src/usePolling.ts:20`). `refresh()`, which runs after Clear
queue and Force close, and a return to the tab both call `tick` while a timer is waiting. Without the line that timer
goes off too and starts a chain of its own. The five tests in `web/src/usePolling.test.tsx` don't come to such a
moment. Seen by the builder of brief 45, and read again in the code.

## Decisions

All settled. None is open.

- **Two tests, because two ways lead there:** a refresh halfway between two looks, and a tab that is hidden and shown
  again halfway between two looks.
- **They compare the whole list of times** at which `load` was called, as the tests beside them do. With an answer
  after 100 ms and an interval of 2 s, a refresh at second 1 gives 0, 1, 3.1 and 5.2 by second 5.2.
- **The hook doesn't change.**

## Files you OWN

- `web/src/usePolling.test.tsx`

## Files you must NOT touch

- `web/src/usePolling.ts` (changed for step 2 only, and put back)

## What to do

1. Write both tests with the file's own helpers `pass` and `showTab`.
2. Take the line out of `tick`, see both tests fail with extra calls in the list, and put it back.

## Acceptance

- The outcome has both failures from step 2, with the times they printed.
- The five tests that exist pass unchanged, and `git diff --stat` names the test file alone.
- `npm run check` exits 0.

## Outcome (2026-12-27)

Two tests in `web/src/usePolling.test.tsx` hold the line. One refreshes at second 1. The other hides the tab at
second 0.5 and shows it again at second 1. Both compare the whole list of times by second 5.2.

With `clearTimeout(timer)` taken out of `tick`, both failed with the same list, and the five older tests still passed:

| Test | Expected | Printed without the line |
| --- | --- | --- |
| a refresh between two looks | 0, 1, 3.1, 5.2 | 0, 1, 2.1, 3.1, 4.2, 5.2 |
| the tab left and back between two looks | 0, 1, 3.1, 5.2 | 0, 1, 2.1, 3.1, 4.2, 5.2 |

The looks at 2.1 and 4.2 are the old timer's own chain. The line is back, `web/src/usePolling.ts` has no diff, and the
test file is the only code file changed. The five older tests are as they were.

`npm run check` exits 0, with 316 tests. Not run: the Playwright specs, a browser walk and the image build, since only
a test changed. Nothing to deploy.

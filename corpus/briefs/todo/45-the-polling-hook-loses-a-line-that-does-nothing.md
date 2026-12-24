# Task 45: The polling hook loses a line that does nothing

**Depends on:** none.

**Builder:** Sonnet: one line out, with the tests as they are.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

One line of the queue page's polling has no effect, and no test notices when it is gone. It stops the timer when the
tab is
hidden, but the timer's own step already does nothing in a hidden tab.

`web/src/usePolling.ts:37-40` calls `clearTimeout(timer)` when the tab hides. The timer runs `tick`, which clears the
timer and
returns at once while `document.hidden` is true. When the tab is shown again, `tick` runs and clears a timer that is
still
waiting, so there are never two. Seen by the builder of brief 37, who took the line out and saw no test fail.

## Decisions

All settled. None is open.

- **The line goes.** One rule in one place, `tick`, decides that a hidden tab asks nothing. A test that only holds the
  line in
  place would test how the hook is written, not what it does.
- **What it costs:** one timer that fires once in a hidden tab and does nothing.
- Nothing changes on the page.

## Files you OWN

- `web/src/usePolling.ts`

## Files you must NOT touch

- `web/src/usePolling.test.tsx`, `web/src/api.ts`

## What to do

1. Take the line out. `onVisibility` then only calls `tick` when the tab is visible.
2. Run the hook's tests as they are.

## Acceptance

- `npx vitest run web/src/usePolling.test.tsx` passes with the test file unchanged, "asks nothing while the tab is
  hidden, and at
  once when it is back" among them.
- In a browser: hide the tab for a minute, and the API's log shows no request in that minute and one at once on
  return.
- `npm run check` exits 0.

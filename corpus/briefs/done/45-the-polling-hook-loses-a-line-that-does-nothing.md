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

`web/src/usePolling.ts:39` calls `clearTimeout(timer)` when the tab hides. The timer runs `tick`, which clears the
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

## Outcome (2026-12-25)

The line is out of `web/src/usePolling.ts`, and the hook's five tests pass with their file unchanged. The rule that is
left was broken twice, and "asks nothing while the tab is hidden, and at once when it is back" failed both times: once
with `tick` asking in a hidden tab, once with nothing asked on return.

Walked in Chromium with the tab really behind another one (`document.hidden` true, no faked state): in 60 seconds the
API's log shows no request, and the queue and the records were both asked at once on return. After a look away of 0.7
seconds, shorter than the 2 seconds between two polls, the page went on at one poll every 2 seconds.

**No test holds the `clearTimeout(timer)` at the start of `tick`.** Without it, a refresh or a return to the tab between
two polls starts a second chain, and the page asks twice as often. A refresh had that gap before this task too. Tried
with a throwaway test and not added, because the test file was not this task's to change.

`npm run check` exits 0. `usePolling.ts` isn't covered by the checked model. Not run: Safari, Firefox, the image build.

Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only.

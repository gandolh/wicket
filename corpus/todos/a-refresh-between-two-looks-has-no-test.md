---
title: A refresh between two looks has no test
created: 2026-12-25
status: promoted
tags: [web]
---

# A refresh between two looks has no test

Promoted on 2026-12-27 to [task 47](../briefs/done/47-a-refresh-between-two-looks-has-its-test.md).

`tick` in `web/src/usePolling.ts` starts with `clearTimeout(timer)`. Take that line out and every test still passes.

It is needed. `refresh()` (after Clear queue or Force close) and a return to the tab both call `tick` while a timer is
running. Without the line the old timer stays and starts a chain of its own, so from then on the page asks twice as
often, and once more after every further refresh.

A test with fake timers: one look, `refresh()` halfway to the next one, then two whole intervals. It counts the calls of
`load`: one at the start, one for the refresh, one per interval after it. Seen by the builder of
[task 45](../briefs/done/45-the-polling-hook-loses-a-line-that-does-nothing.md) and read again in the code, not run.

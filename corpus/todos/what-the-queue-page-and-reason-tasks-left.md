---
title: What the queue page and reason tasks left
created: 2026-12-24
status: promoted
tags: [server, web]
---

# What the queue page and reason tasks left

Promoted on 2026-12-24 to [task 41](../briefs/done/41-a-reason-the-page-does-not-know-shows-failed-alone.md), [task
44](../briefs/blocked/44-a-long-row-keeps-its-failure-word-on-the-line.md) (waits for its drawing) and [task
45](../briefs/done/45-the-polling-hook-loses-a-line-that-does-nothing.md).

Seen by the builder of tasks 37 and 38. None of it was changed.

1. **A cloud body of plain `null` is filed as "Unexpected".** `chat` in `server/src/features/queue/runner.ts` reads
   `.message` of the parsed body, so `null` throws before the check that would call it a bad answer.
2. **A tab left open refuses the records after the list of words grows.** `recordSchema` in `shared/src/api.ts` takes
   only the words it knows. When a word is added, a page loaded before the deploy fails the whole answer of
   `GET /v1/records` until it is reloaded.
3. **One line of the polling hook has no test.** Taking out the line that clears the timer when the tab hides fails no
   test, because `tick` returns early for a hidden tab anyway. Either the line can go or a test should say why it is
   there.
4. **In a tight row the word goes under "Failed".** With a long date in Finished and a run of "2 min 00 s", the reason
   stands under "Failed" in the same cell at 1280 px. The drawing showed short rows only. Nothing runs out of the card
   from 320 to 1400 px.

**Not run by tasks 37 and 38:** the Playwright specs under `web/e2e` (their fixture was changed), Safari, Firefox, the
dark theme by eye, the image build.

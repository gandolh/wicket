---
title: A long row of Recent calls is still cut in two ranges of window width
created: 2026-12-25
status: promoted
tags: [web, design]
---

# A long row of Recent calls is still cut in two ranges of window width

Promoted on 2026-12-27 to [task 46](../briefs/blocked/46-a-card-too-narrow-for-its-longest-row-shows-the-list.md)
(waits for its drawing).

In windows of 670 to 748 and of 1054 to 1132 px the longest row of Recent calls runs out of its card. Short rows never
do. It was so before [task 44](../briefs/done/44-a-long-row-keeps-its-failure-word-on-the-line.md), which mended every
wider window.

The table starts at a card of 620 px (`@min-[620px]` in `web/src/QueueView.tsx`), and the longest row needs 699 px with
12 px beside each cell. If the table started at 699 px, those windows would show the narrow list, which a phone shows
today. That is another layout on the screen, so it is drawn first and waits for the owner's yes.

To see it, a call needs yesterday's date, a time with PM, a wait of over a minute and "Wrong format". With short rows
every width passes.

# Task 46: A card too narrow for its longest row shows the list instead of the table

**Drawing:** design/46-a-card-too-narrow-for-its-longest-row-shows-the-list/, approved 2026-12-27. The table starts at
a card of 712 px, not at the 699 px the brief first named. Where a number here and the drawing differ, the drawing
wins.

**Depends on:** none.

**Builder:** Sonnet: two class names and a sweep over the window widths.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

In windows of 670 to 748 and of 1054 to 1132 px, a long row of Recent calls is wider than its card. The word that says
why a call failed is cut at the edge, and the card scrolls sideways. Short rows never do it.

The table starts at a card of 620 px and the list is shown below that (`web/src/QueueView.tsx:206` and `:236`, both
`@min-[620px]`). The longest row of that day needed 699 px with 12 px beside each cell, so cards of 620 to 698 px are too narrow
for it. Measured again for the drawing on 2026-12-27: a column is as wide as its widest cell in any row, so rows add up.
One long row needs 689 px, with a wait of 12 minutes 697, with a call that never started as well 703, with a run of 10
minutes 705, and a ticket of five digits 7 px more. Measured by the builder of brief 44, who left it because the list is another layout there than the drawn one.
A long row has yesterday's date, a time with PM, a wait of more than a minute and "Wrong format".

## To draw first

Recent calls with four invented calls, one of them the long one, in light and dark:

- a window of 720 px: today the table with its cut row, proposed the list;
- a window of 1100 px, where the card is the right one of two columns: the same pair;
- a window of 1100 px with short rows only. Today the table fits there, and it becomes the list as well.

The list is the one that cards of 480 to 619 px show today: the app and the outcome on the first line, the rest on the
second.

## Decisions

All settled. None is open.

- **The table starts at a card of 712 px** (705 and 7, from the measurements above; the owner's yes of 2026-12-27 was
  for this number). Up to 726 px the page at 1280 px stays as it is, because the card is 726 px wide there. Below it stands today's list,
  with no new layout and no new word.
- **The card's width decides, not what its rows hold.** A page that changes its layout when a long call comes in would
  jump every few seconds.
- **The space beside the cells stays at 12 px below 796 px,** as brief 44 set it.
- **`docs/design.md` says the new number.**

## Files you OWN

- `web/src/QueueView.tsx` (the two widths in `RecordsTable`), `docs/design.md`, a design folder for this brief's
  drawing

## Files you must NOT touch

- `web/src/components/Table.tsx`, `shared/src/api.ts`, `web/src/QueuePage.tsx`

## What to do

1. Sweep every window width from 320 to 1400 px with the long row, with brief 44's four calls and with short rows, and
   write down where a row is wider than its card.
2. Change both widths together. If only one changes, a card shows both layouts or none.
3. Sweep again, in light and dark.

## Acceptance

- The built page is captured beside the pictures of the drawing, and the outcome names every difference.
- In the second sweep no row is wider than its card at any width, and exactly one of the two layouts shows at each.
  This holds for the default model name of 12 letters: with a name of 16 letters the table needs 721 px, and the
  outcome says so.
- At 1280 and 390 px the page is the same picture before and after.
- `web/src/QueueView.test.tsx` passes unchanged, and so does `npm run test:e2e -w @wicket/web`.
- `npm run check` exits 0.

## Outcome (2026-12-27)

Recent calls is a table only in a card of 712 px or more. Cards of 620 to 711 px now show the list, which is every
window of 670 to 761 and of 1054 to 1145 px. The word that says why a call failed is no longer cut there. Two class
names in `web/src/QueueView.tsx` changed, and `docs/design.md` says the new number.

**Every window from 320 to 1400 px, one by one, where a row is wider than its card.** Light and dark gave the same
numbers, and each width showed exactly one of the two layouts, before and after.

| Calls | Before | After |
|---|---|---|
| the long row | 670-738, 1054-1122 | none |
| brief 44's four | 670-744, 1054-1128 | none |
| the drawing's four | 670-746, 1054-1130 | none |
| short rows | none | none |
| the brief's widest: 12 min wait, 10 min run, one never started, five-digit ticket | 670-761, 1054-1145 | none |
| the long row, a model name of 16 letters | 670-770, 1054-1154 | 762-770, 1146-1154 |

**What the table needs,** measured again with the app `just-a-bot`: 689, 697, 703, 705 and 712 px, the brief's own
numbers. The widest case fills the card of 712 px exactly.

**What still runs out of its card:**

- A model name of 16 letters. The long row then needs 721 px, and with the widest cells beside it 744, which is more
  than the 726 px of the card at 1280.
- An app name longer than `just-a-bot`, on top of the widest cells: `paper-mill` needs 714 px, a name of 13 letters
  741, one of 17 letters 766.
- On top of the widest cells, a wait or a run of ten hours or more (714 px each) or a ticket of six digits (720).

**Beside the drawing:** the seven pictures and the built page show no difference beyond the pictures' own compression,
so there is none to name. The README there gives the windows as 670 to 750 and 1054 to 1132 px, which is the sketch's
699; with 712 they end at 761 and 1145.

**At 1280 and at 390 px** the whole page is the same file byte for byte before and after, in light and dark, with each
of the six sets of calls.

`web/e2e/recent-calls.spec.ts` is new. It holds that the widest calls stay inside their card and that each width shows
one layout, the right one, on both sides of every change. It fails on the old widths, on 699, 711 and 713, when only one
of the two widths changes, when the window's width decides, and with 16 px beside the cells. It runs with
`npm run test:e2e -w @wicket/web`, not with `npm run check`.

`web/src/QueueView.test.tsx` passes unchanged. `npm run test:e2e -w @wicket/web` and `npm run check` exit 0. Not run:
Firefox, Safari, the image build.

Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only.

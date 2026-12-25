# Task 44: A long row keeps its failure word on the line

**Drawing:** design/44-a-long-row-keeps-its-failure-word-on-the-line/, approved 2026-12-25. Where a number here and
the drawing differ, the drawing wins.

**Depends on:** 43, which may bring the longest word.

**Builder:** Sonnet: one width in the table's classes, after the drawing.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

In Recent calls the word that says why a call failed stands beside "Failed". In a long row, with yesterday's date and
a run of
some minutes, it drops under "Failed" in the same cell. The approved drawing had short rows only, so nobody has said
yes to that.

The drawing of 2026-12-24 showed more: at 1280 px, with a wait of over a minute in one row and times written with "PM",
the table is 21 px wider than its card, so "Wrong format" is cut at the card's edge.

`Outcome` (`web/src/QueueView.tsx:48`) lets the line break only between the two words, and the last cell at line 229
may wrap.
The builder of brief 38 did that because the row ran 6 px out of its card at 1280 px with "Wrong format". The table
already uses
12 px instead of 16 px beside each cell when its card is narrower than 675 px (`web/src/QueueView.tsx:206`).

## To draw first

Recent calls at 1280 px with four rows: yesterday's date and "2 min 00 s" with "Failed Wrong format", the same with
"Failed Cloud
error", an OK call of today, and one that never started. Two pictures side by side:

- today, with the word under "Failed" in the two long rows;
- proposed, with 12 px beside each cell: nothing is cut, "Failed Cloud error" stands on one line, and only the longest
  row, with a wait of over a minute, still has its word under "Failed".

## Decisions

All settled. None is open.

- **The narrower space, not another layout.** It gives back about 56 px over seven columns, and 6 px were missing. No
  column goes
  away and no text gets smaller. In the longest row 4 px or more are still missing, and there the word goes under "Failed".
- **It applies up to the card width where the longest row fits with 16 px.** The builder measures that width with the
  longest word
  of `FAILURE_LABELS`, "10 h 00 min" in Ran and a date with a two-digit day, and writes it in the class.
- **Where the row still doesn't fit, the word goes under "Failed" as today.** Nothing runs out of the card.
- Nothing is stored or read differently.

## Files you OWN

- `web/src/QueueView.tsx`, and a design folder for this brief's drawing

## Files you must NOT touch

- `web/src/components/Table.tsx`, `shared/src/api.ts`

## What to do

1. Measure the long row at each card width from 620 px up, with invented calls.
2. Move the width in the two classes at line 206.
3. Look at it from 320 to 1400 px, in light and dark.

## Acceptance

- The built page or window is captured beside the pictures in
  `design/44-a-long-row-keeps-its-failure-word-on-the-line/`, and the outcome names every difference.
- At 1280 px the four rows of the drawing look like it: no word is cut, in the longest row either.
- From 320 to 1400 px no row runs out of its card.
- The tests in `web/src/QueueView.test.tsx` pass unchanged.
- `npm run check` exits 0.

## Outcome (2026-12-25)

The cells of Recent calls take 12 px of side space instead of 16 in every card narrower than 796 px, where it was 675.
From 1200 px up nothing is cut any more, and "Failed Cloud error" stands on one line. **One line of the Acceptance is
not met:** in two narrower ranges a long row still runs out of its card, as it did before (below).

**Measured,** with invented calls, en-US times with "PM", "10 h 00 min" in Ran, Dec 23 and a wait of "1 min 04 s" as in
the drawing. "Wrong format" is the longest word at 86 px; "Slow schema" takes 81.

| Space beside each cell | Nothing cut from | All on one line from |
|---|---|---|
| 16 px | 751 px | **796 px** |
| 12 px | 699 px | 744 px |

The width in the class is 796. The widest card the page has today is 789 px, so the table always takes 12 px. With
a clock of 24 hours the row needs 8 to 24 px less (tried in German, Romanian and British English).

**Every window from 320 to 1400 px, one by one, where a row runs out of its card:**

| Calls | Before | After |
|---|---|---|
| the drawing's four | 670-796, 1054-1180, 1200-1400 | 670-744, 1054-1128 |
| the longest row | 670-800, 1054-1184, 1200-1400 | 670-748, 1054-1132 |
| yesterday, a wait of 2 s, a run of 2 min | 670-715, 725-767, 1054-1099, 1109-1151 | 670-715, 1054-1099 |
| a day of short rows | none | none |

What is left are cards of 620 to 698 px. There the longest row is up to 79 px too wide even with 12 px and its word
under "Failed", and the card scrolls sideways. Showing the narrow list up to 698 px instead of 619 would
end it, but that is another layout than the drawn one, so it was left for a drawing of its own.

**Beside the drawing:** with its four calls and its time of day, the built page and `proposed.webp` show no difference
beyond the picture's own compression, and the page before matches `today.webp` the same way. There is none to name. The
dark theme and seven more widths were looked at too.

No unit test holds the width: the page's tests read text, not layout, and `web/src/QueueView.test.tsx` passes
unchanged. The sweep above is the check, and it fails on the old width. `docs/design.md` says the new number.

`npm run check` exits 0. Not run: Safari, Firefox, the image build.

Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only.

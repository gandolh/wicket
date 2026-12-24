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

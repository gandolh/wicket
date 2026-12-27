# Task 46: a card too narrow for its longest row shows the list instead of the table

The drawing for task 46, approved by the owner on 2026-12-27 with one choice, below. This folder is the record of what
was approved. Nobody edits it later.

The table starts at a card of 712 px, not at the 699 px the brief first named.

The sketch in `sketch.patch` and the pictures use 699 px. At 720 and 1100 px the pictures look the same with 712.

| File | What it shows |
| --- | --- |
| `today-720.webp` | Recent calls in a 720 px window as it was: the table, with the last column of the long row cut |
| `proposed-720.webp` | The same as approved: the list |
| `proposed-720-dark.webp` | The approved list in the dark theme |
| `today-1100.webp` | A 1100 px window, where the card is the right one of two columns, as it was |
| `proposed-1100.webp` | The same as approved |
| `today-1100-short-rows.webp` | A 1100 px window with short rows only, as it was: the table fits |
| `proposed-1100-short-rows.webp` | The same as approved: the list there too |
| `sketch.patch` | The sketch the proposed pictures were taken from |

## What is new

In windows of about 670 to 750 px and of 1054 to 1132 px, Recent calls shows each call as two lines of a list, as
narrower cards already do. Before, it was a table there, and the last column of a long row was cut.

## What stays as it is

Every other width, every word and colour. The cost was shown and accepted: in those windows short rows become a list
too, and the page gets longer there (a list row is 71 px high, a table row 40).

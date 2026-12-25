# Task 43: Recent calls names a schema that took too long

**Drawing:** design/43-recent-calls-names-a-schema-that-took-too-long/, approved 2026-12-25. Where a number here and
the drawing differ, the drawing wins.

**Depends on:** 42.

**Builder:** Sonnet: one label and its test, after the drawing.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

Recent calls says "Wrong format" for a call that failed because its schema took more than a second to check. That
sends the
person to the model's answer, while the schema of the app that asked is what needs work.

The word `slow-schema` is kept for such a call since 42, and its label in
`FAILURE_LABELS` (`shared/src/api.ts:166`) is still "Wrong format". The server's log has said `slow-schema` from the
start
(`server/src/features/queue/format.ts:109`).

## To draw first

One row of Recent calls that says "Failed Slow schema", between a "Failed Wrong format" and a "Failed Bad schema", at
1280 px
and at 390 px. Place, ink and weight are those of `design/38-a-failed-call-says-why-in-one-word/`. Only the word is
new.

## Decisions

All settled. None is open.

- **"Slow schema",** beside the "Bad schema" that is there: both are about the caller's schema, and both are two short
  words.
- **Rows kept before stay "Wrong format".** Nothing in them says that the schema was slow.
- Nothing is stored or read differently.

## Files you OWN

- `shared/src/api.ts` (the label), `web/src/QueueView.test.tsx`, and a design folder for this brief's drawing

## Files you must NOT touch

- The server

## What to do

1. The row in the test's table, then the label.
2. Look at it with a stand-in cloud and a schema that takes too long.

## Acceptance

- The built page or window is captured beside the pictures in
  `design/43-recent-calls-names-a-schema-that-took-too-long/`, and the outcome names every difference.
- A call that ends as `slow-schema` shows "Failed Slow schema" in the table and in the narrow list.
- The captures at 1280 px and 390 px look like the drawing.
- `npm run check` exits 0.

## Outcome (2026-12-25)

Recent calls says "Failed Slow schema" for a call stopped because its schema took more than a second to check, in the
table and in the narrow list. One label changed in `FAILURE_LABELS`. Nothing is stored or read differently, and the
server is not touched.

The row in the table of `web/src/QueueView.test.tsx` was changed first and seen to fail against the old label. The new
label put on `wrong-format` too makes that word's own row fail.

Walked in Chromium with a stand-in cloud and a schema that really takes too long, on a throwaway database that older
servers had filled. The new call says "Slow schema", beside a "Wrong format" and a "Bad schema" of the same run, at
1280 and at 390 px. A slow schema kept before task 42 still says "Wrong format", and the eight rows from before are the
same in every column.

With the drawing's calls and its time of day, the built page and `wide-proposed.webp` and `phone-proposed.webp` show no
difference beyond the pictures' own compression. There is none to name.

`npm run check` exits 0. Not run: Safari, Firefox, the image build.

Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only. The word itself comes from task 42's
server, so it is seen once that one is out. A page that was open before needs one reload.

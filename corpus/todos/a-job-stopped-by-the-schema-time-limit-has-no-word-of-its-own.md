---
title: A job stopped by the schema's time limit has no word of its own
created: 2026-12-24
status: promoted
---

Promoted on 2026-12-24 to [task 42](../briefs/done/42-two-more-failures-are-kept-under-the-right-word.md) and [task
43](../briefs/blocked/43-recent-calls-names-a-schema-that-took-too-long.md) (waits for its drawing).

A job that fails as `slow-schema` is recorded as `wrong-format`, so Recent calls shows "Wrong format" for it. The
runner records every format failure but `bad-schema` under that word (`server/src/features/queue/runner.ts`), and the
list of words was written before `slow-schema` existed.

**What to change:** a word of its own in `runner.ts`, in `shared/src/api.ts` and on the page, with its line in
`corpus/wiki/api.md`. The checked model covers `runner.ts`: run it after the change.

**Also seen, for a builder:** the root `node_modules/ajv` is version 6, ESLint's own; the server's ajv 8 is in
`server/node_modules`. A log check that preloads a `data:` address puts the thrown text into the stack's frame and looks
like a leak: preload a file.

---
title: Unslop Wicket's UI text and look
created: 2026-12-01
status: promoted (brief 26, [26-unslop-the-ui](../briefs/done/26-unslop-the-ui.md))
---

The findings and the reasons are in [the wiki page](../wiki/ai-tells.md). This todo waits for the owner's go on it
and on its four owner calls. No brief is filed yet. Quoted strings keep the source's straight apostrophes.

## The words

### Clear queue dialog

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `web/src/QueuePage.tsx:182` | `Nobody is waiting right now; clearing drops any ticket that joins before you confirm.` | `Nobody is waiting. Clearing drops any ticket that joins before you confirm.` | 28 |

No test asserts this string.

## The look

| File and line | Today | Fix | Rule |
|---|---|---|---|

No Change findings. Every look finding is Keep (the board drew it, or the hit does another job) or an Owner call
(the account page's structure), all on the wiki page. The detector reported no hits.

# Task 26: Unslop Wicket's UI text

**Depends on:** brief 23 (the research).
**Builder:** Sonnet. Three web files and one glossary line.
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Promoted 2026-12-05 from [the todo](../../todos/unslop-the-ui.md); the research is [ai-tells.md](../../wiki/ai-tells.md).

## Decisions

All settled. None of them is open.

- **The Change row.** `web/src/QueuePage.tsx`'s empty-queue line in the Clear queue dialog becomes
  `Nobody is waiting. Clearing drops any ticket that joins before you confirm.`
- **Owner call 1, curly apostrophes: curly**, as the board drew and the other apps carry. The 15 lines in
  `web/src/messages.ts` (11), `web/src/QueuePage.tsx` (3) and `web/src/AuthGate.tsx` (1) change.
- **Owner call 2, "aborts": keep**, and "abort" leaves the glossary's `_Avoid_` line for **Force close**.
- **Owner call 3, the passive lines in the Clear queue dialog: keep.**
- **Owner call 4, the account page: keep it plain**, with no card.
- The server's error bodies stay as they are: callers build on them.

## Files you OWN

- `web/src/QueuePage.tsx`, `web/src/messages.ts`, `web/src/AuthGate.tsx`.
- Corpus: [glossary.md](../../wiki/glossary.md), [ai-tells.md](../../wiki/ai-tells.md), [status.md](../../wiki/status.md),
  [log.md](../../log.md), the todo.

## Acceptance

- [ ] No UI string in the three files holds a straight apostrophe; the dialog line reads as above.
- [ ] `npm run check` exits 0; the browser tests pass; `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts wicket deploy` from vps-deploy (the web build only).

## Owner decisions

- Answered 2026-12-05 (owner): "also approved the unslop thing", with the work style "Always pick recommended". Each
  owner call above is the research's recommendation.

## Outcome (2026-12-05)

Built as briefed. The dialog line changed; 15 lines took the curly apostrophe (`’`), the Force close line's
`{running.app}’s` among them. No test quoted any of these strings. The glossary's Force close entry now avoids
"kill, stop".

**Ticket:** none moved; the board was not reachable from this session.
**Commits:** `339a858` (web) and this commit (corpus).
**Checks run:** `npm run check` (exit 0); the browser tests with the session's Chromium (`CHROME=…`), 48 passed and the
44 screenshot cases skipped as designed; three screenshots by the shot spec (Clear queue dialog and API-down at 1280
light, the unreachable gate at 390 dark), the curly apostrophes rendering; `bash corpus/lint.sh`.
**Checks skipped:** a screenshot of the dialog with nobody waiting: no fixture has an empty queue with the dialog open,
and the change is one string literal.
**Owner steps:** `node cli.ts wicket deploy` from vps-deploy.

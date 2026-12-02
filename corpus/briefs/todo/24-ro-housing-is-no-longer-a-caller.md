# Task 24: Wicket's docs name just-a-bot as its only caller

**Depends on:** ro-housing's brief 45 (the Saved tab and Fill the gaps go) deployed, and vps-deploy's brief 54 (the
ro-housing stack stops passing a Wicket token; the owner removes its pair from the box).
**Builder:** Sonnet.
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from ro-housing's rethink of that day. The owner chose a star on each listing over ro-housing's Saved
tab, so Fill the gaps, ro-housing's one use of Wicket, goes.

## Context

Wicket's code never names its callers: the names come from `WICKET_APP_TOKENS` on the box, which vps-deploy's setup
writes and vps-deploy brief 54 trims. Its docs and wiki do name ro-housing:

- `docs/owner-setup.md`: the `WICKET_APP_TOKENS` example (line 53) and the `printf` that makes it (line 109) both have a
  `ro-housing=` pair; step 9, "Pick the reasoning level", times "Fill the gaps" in ro-housing beside `/ask`; step 10,
  "Wicket checks the answer's format", checks one "Fill the gaps" and explains what changed for ro-housing.
- [wiki/overview.md](../../wiki/overview.md), "Who calls it": just-a-bot and ro-housing.
- [wiki/glossary.md](../../wiki/glossary.md), **App**: the examples `just-a-bot`, `ro-housing`.
- [wiki/api.md](../../wiki/api.md), its summary: "just-a-bot and ro-housing quote it".
- [corpus/CLAUDE.md](../../CLAUDE.md), line 74: changing api.md means telling the owner, "because just-a-bot's and
  ro-housing's briefs quote it".

`docs-site/docs/guides/` is generated from `docs/` (git-ignored), so it follows. The README's hero image shows two
ro-housing tickets, and its `alt` text says so; that describes the picture, and stays until the image is retaken.

## Decisions

All settled. None of them is open.

- The examples show one pair, `just-a-bot=<token>`, and say a new caller adds its own pair.
- Step 9 times about ten `/ask` questions instead of five fills and five questions.
- Step 10 keeps the deploy note and checks with `/ask`; the paragraph on ro-housing's dropped fields goes.
- "Who calls it" lists just-a-bot, with one line: ro-housing called it for Fill the gaps from 2026-11-05 until its
  rethink of 2026-12-02 dropped the feature.
- The glossary example, api.md's summary and corpus/CLAUDE.md's line name just-a-bot alone.
- Dated history (status.md, log.md, research-odysseus.md, the done briefs) stays as written.

## Files you OWN

- `docs/owner-setup.md`, `corpus/wiki/overview.md`, `corpus/wiki/glossary.md`, `corpus/wiki/api.md` (the summary),
  `corpus/CLAUDE.md` (the one line), `corpus/index.md` (regenerated), `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- Any code, the README and its image, other repos.

## Steps

1. The edits above.
2. `bash corpus/lint.sh --index`, then `bash corpus/lint.sh`.
3. `npm run docs` builds the docs site.

## Acceptance

- [ ] `grep -rn "ro-housing" docs/ corpus/wiki/overview.md corpus/wiki/glossary.md corpus/CLAUDE.md` finds only the
      dated line in "Who calls it".
- [ ] `npm run docs` exits 0.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts wicket-docs deploy` from vps-deploy (the docs site only; no server change).

## Owner decisions

- Answered 2026-12-02 (owner, in ro-housing's rethink): "Star instead (Recommended)", which drops Fill the gaps. The
  wording here is the controller's call.

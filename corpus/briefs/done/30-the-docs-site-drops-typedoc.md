# Task 30: The docs site drops TypeDoc

**Depends on:** nothing.

**Builder:** Sonnet: a dependency and its override out, and the lines and links that named its pages.

**Before you start:** run `brief-board guide`.

## Context

On 2026-12-15 the owner chose to drop typedoc from Atrium, newspapper, just-a-bot and imbatranimOS: typedoc
0.28.20, the newest (2026-07-05), asks for minimatch 10, no minimatch 10.x carries the fixes for
GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4, and typedoc breaks on minimatch 11. No more widely used generator
replaces it.

Wicket's `npm audit` is clean only because `docs-site/package.json` overrides `typedoc > minimatch ^11.0.12`. That
works by luck. typedoc's own glob calls minimatch's `matchOne`, which minimatch 11 made private, whenever it walks
into a subfolder of an entry point's folder. `shared/src/` holds only `api.ts` and `index.ts`, so the call never
runs here; run against the other four repos' settings on 2026-12-15, the same typedoc on minimatch 11.0.13 failed with
`mini.matchOne is not a function`. The first subfolder in `shared/src/` breaks this docs build the same way. Asked the
same day, the owner chose to drop typedoc here too (rejected: keeping it, with the trap written down).

What goes is the generated `@wicket/shared` reference at `/wicket/docs/reference/`. The pages rendered from the
corpus and `docs/` stay.

`docs-site/` is its own npm package with its own lockfile, not a workspace.

| Where | Today | To |
|---|---|---|
| `docs-site/package.json` | `typedoc` 0.28.20; `"ref": "typedoc"`; `docs` runs `npm run ref`; the `typedoc` override; the `description` naming "a TypeDoc reference over the shared API contract" | all go; the description names the wiki and the guides only |
| `docs-site/typedoc.json` | the settings | deleted |
| `docs-site/.gitignore:10-11` | `static/reference/` and its comment | the entries go |
| `docs-site/docusaurus.config.ts:46` | the navbar's "API reference" link | the link goes (and the `items` list, if it is left empty) |
| `docs-site/sidebars.ts:24` | the "@wicket/shared (TypeDoc)" link | the link goes |
| `docs-site/docs/index.mdx:36` | the Reference row | the row goes |
| `docs-site/README.md:10, 19-20` | the Reference row; "TypeDoc reads `shared/`, so install the repo root first" | both go |
| `corpus/routing.md:33` | `docs-site/static/reference/` among the rendered folders | without it |
| `corpus/wiki/architecture.md:43-44`, `corpus/wiki/status.md:47-48` | "with TypeDoc over `shared`" | without TypeDoc |

## Decisions

All settled. None is open.

- **typedoc goes, with its override and everything that exists only for it.** Nothing replaces the reference.
- **`npm uninstall typedoc` inside `docs-site/`**, and delete the `typedoc` override from that package's
  `overrides`.
- **Check whether the root still needs installing first** for the docs build: the README's note existed for TypeDoc.
  If nothing else in `docs-site` reads `shared/`, the note goes.
- **History stays.** Done briefs and past log entries keep naming TypeDoc.

## What to do

1. The table's edits, and `npm uninstall typedoc` in `docs-site/`.
2. `npm audit` reports 0 in `docs-site/` and at the root.
3. `git grep -n -i "typedoc\|/reference/" -- ':!corpus/briefs/done' ':!corpus/log.md' ':!**/package-lock.json' ':!vendor'`
   finds nothing that describes today.
4. `npm run docs` in `docs-site/` builds, and `docs-site/dist/` has no `reference/` folder.
5. `npm run check` at the root.

## Files you OWN

- The files and lines in the table, `docs-site/package-lock.json`
- `corpus/log.md`

## Files you must NOT touch

- The API, `shared`, the root `package.json` and its lockfile, every other dependency, `vendor/`
- Done briefs and past log entries

## Acceptance

- `npm audit` reports 0 in `docs-site/` and at the root.
- Step 3's grep finds nothing current; `npm run docs` in `docs-site/` exits 0.
- `npm run check` exits 0 with the same test count as before.
- The outcome names the owner step: `node cli.ts wicket-docs deploy` from vps-deploy.
- `bash corpus/lint.sh` is clean.

## Outcome (2026-12-15)

Done in c8881a8. typedoc, its `ref` script, its `typedoc > minimatch` override, `typedoc.json`, the gitignore entries, the navbar and sidebar links, the landing-page and README Reference rows, the "install the repo root first" note and the corpus mentions are gone. Nothing else in `docs-site` reads `shared/`, so the root install is no longer needed for the docs build. The lockfile lost typedoc, mini-shiki, the shiki packages, markdown-it with linkify-it, mdurl, uc.micro and punycode.js, typedoc's nested minimatch, brace-expansion and balanced-match, `@isaacs/nonrecursive-glob-match`, and `yaml` (only typedoc used it). `npm audit` reports 0 in `docs-site/` and at the root; `npm run docs` exits 0 and `dist/` has no `reference/` folder. `npm run check` exits 0 with 19 test files and 230 tests, as before (230 before).

**Owner step:** from the vps-deploy checkout, `node cli.ts wicket-docs deploy`.

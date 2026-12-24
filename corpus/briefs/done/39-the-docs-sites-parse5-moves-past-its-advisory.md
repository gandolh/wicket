# Task 39: The docs site's parse5 moves past its advisory

**Depends on:** none.

**Builder:** Sonnet: one override in the docs site, its lockfile from npm, and a docs build.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from the check of tasks 37 and 38. `npm audit --omit=dev` in `docs-site/` was run that day; nothing
was changed.

## Context

`docs-site/` has its own lockfile, and Docusaurus is a dependency there, not a dev dependency. So the audit of what
ships counts the docs build's packages. It names two high advisories:

- `domutils`, known since 2026-12-22: no version works with Docusaurus 3.10.2. It stays.
- `parse5` 7.3.0, GHSA-wp8c-jm64-5g84, fixed in 8.1.1. It comes through `cheerio` (the blog plugin of
  `@docusaurus/preset-classic` and `@easyops-cn/docusaurus-search-local`), `parse5-htmlparser2-tree-adapter`,
  `parse5-parser-stream` and `hast-util-raw` (under `@docusaurus/mdx-loader`).

The docs site is built on the owner's machine from this repo's own Markdown and served as static files. No request
reaches `parse5`. The reason to move it is that the audit line then names one known package and a new advisory is seen
at once.

## Decisions

All settled. None is open.

- **An override in `docs-site/package.json`, beside the ones that are there.** 8.1.1 is a major step, and no direct
  dependency asks for it, so nothing can be updated in its place.
- **Start with the narrowest override that clears the audit:** `parse5` at `^8.1.1` under `cheerio`. If the audit still
  names `parse5` through `hast-util-raw`, widen it to that package too, and say which packages now hold which version.
- **The lockfile is written by npm** (`npm install --package-lock-only` in `docs-site/`, then `npm ci` there), never by
  hand.
- **The docs build is the test.** `npm run docs` in `docs-site/` builds every page, and the search index of
  `docusaurus-search-local` is made by the package that carries `cheerio`. The build exits 0, a page with a table and
  one with a code block look as before in the built files, and the search index file is there and not empty.
- **If a dependant breaks with 8.1.1,** take the override out again, leave the lockfile as it was, and close the task
  with what broke and the four ways on (drop the package, replace it, another override, leave it with its reason).
  Don't bend a package to make the build pass.

## Files you OWN

- `docs-site/package.json` (`overrides` only), `docs-site/package-lock.json`
- `corpus/wiki/status.md`: the line about dependencies, if one goes stale

## Files you must NOT touch

- The root `package.json` and `package-lock.json`, `server/`, `web/`, `shared/`

## Acceptance

- `npm audit --omit=dev` in `docs-site/` names no `parse5` advisory. `domutils` may stay.
- `npm ci` in `docs-site/` exits 0 from the committed lockfile, and `npm ls parse5` there shows no 7.x copy, or the
  outcome note names each one that is left and who holds it.
- `npm run docs` in `docs-site/` exits 0, and the built site has its pages and its search index.
- `npm run check` at the root exits 0.
- Deploy step: the docs site only (`node cli.ts wicket-docs deploy`), the owner's.

## Outcome (2026-12-24)

`parse5` is 8.1.1 everywhere in `docs-site/`, and no 7.x copy is left. `npm audit --omit=dev` there names no `parse5`
advisory; `domutils` stays.

Two changes did it: the override under `cheerio`, and `hast-util-raw` updated by npm in the lockfile from 9.1.0 to
9.2.2, inside the range `rehype-raw` already asks for.

**The second override was tried and taken out.** With `parse5` 8.1.1 forced under `hast-util-raw` 9.1.0, the audit
was clean and the built site was byte-identical to the one before, but text at the end of a raw HTML fragment was
dropped: `<div>y` kept the `div` and lost the `y`, and `<b>x</b> tail` lost `tail`. No page here has such a fragment,
so the build said nothing. `hast-util-raw` 9.2.2 asks for `parse5` 8 itself and keeps that text, so it needs no
override.

Checked against the packages of the commit before: the same inputs through `hast-util-raw` and through both copies of
`cheerio` give the same output. `npm ci`, `npm run docs` and `npm run typecheck` exit 0 in `docs-site/`. The search
index and the sitemap are byte-identical, and so are all tables and code blocks of the 22 pages. The pages differ only
in asset hashes and in fewer blank lines where 9.1.0 had left a run of them before each table.

Owner step: `node cli.ts wicket-docs deploy` from vps-deploy.

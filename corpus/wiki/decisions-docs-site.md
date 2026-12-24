---
summary: Why the docs build in `docs-site/` takes `domutils` through `domutils-compat`, a small folder package of our own in `docs-site/vendor/` (brief 40, 2026-12-24). Six advisories are fixed in 4.1.0, and the packages above it still call names the 4 line dropped. The two install steps in their order, why `npm ls domutils` is the proof and not the audit, what was rejected, and the day the folder goes. Read before changing an override or a dependency in `docs-site/package.json`.
updated: 2026-12-24
---

# Decisions: the docs site's packages

Kept apart from [decisions.md](decisions.md), which is close to its 200 lines.

## The docs build takes domutils through a small layer of our own
_2026-12-24_, the owner: a troublesome package is replaced, or we write a small one of our own, before we accept it.
`domutils` up to 4.0.2 has six advisories, two of them high, about deeply nested or wide documents. 4.1.0 fixes them.
Docusaurus 3.10.2 brings it in through `renderkid`, `cheerio` and `svgo`, and no release of those asks for 4.1.

[`docs-site/vendor/domutils-compat/`](../../docs-site/vendor/domutils-compat/README.md) exports everything the fixed
`domutils` exports and adds back the seven names the 4 line dropped. It walks no tree itself. The real package is
installed as `domutils-upstream`, so `npm audit` still checks its true name and version. The four files are a copy from
the skill library's `corpus-docs-site` skill, which holds the tests. Don't edit them here.

It goes in with two steps, in this order, and npm writes the lockfile:

1. **The override alone.** `"domutils": "^4.1.2"` under `overrides`, `npm install`, `npm update domutils`. This takes
   every nested copy out of the lockfile.
2. **The folder.** `"domutils": "file:./vendor/domutils-compat"` under `dependencies`, the override becomes
   `"$domutils"`, and `npm install` runs twice.

Both at once, on a lockfile that still holds a nested copy, writes links to folders that don't exist, and `npm audit`
then calls the broken lockfile clean. So the proof is `npm ls domutils`: exit 0, and every user on
`./vendor/domutils-compat`.

Rejected: the override to `^4.1.2` alone, which gives a clean audit and a docs build that fails with
`adapter.isTag is not a function`; accepting the advisories; and a `domutils` written from scratch, about 1,400 lines
to keep up instead of 29.

**The day it goes:** when `cheerio`, `cheerio-select`, `css-select`, `htmlparser2` and `renderkid` in the tree ask for
`domutils` 4.1 or newer themselves. Then the dependency, the override and the folder are removed together
([brief 40](../briefs/done/40-the-docs-build-takes-domutils-through-a-layer-of-our-own.md)).

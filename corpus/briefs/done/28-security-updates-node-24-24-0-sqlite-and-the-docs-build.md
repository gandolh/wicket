# Task 28: Security updates: Node 24.24.0, SQLite and the docs build

**Depends on:** Step 1 waits for my-personal-skills 70 (house-style 1.9.0); the other steps don't.

**Builder:** Sonnet: pinned versions and the checks that prove them.

**Before you start:** run `brief-board guide`.

## Context

Wicket's image runs a Node two security releases old, and `npm audit` reports 54 findings, 43 of them in the docs site's build. This brief moves both.

It comes from an audit of every dependency in the estate on 2026-12-12. A package moves for one of three reasons: a known fault, the end of its support, or a fix this repo needs. A newer version alone is not a reason.

## What reaches the running app

In the running API: `glob` and `minimatch` under the static files plugin, which never get a pattern from a request. The critical ones are in the docs build, which runs only on the deploying machine.

## What changes

| Folder | `npm audit` today | After |
|---|---|---|
| root | 11 (1 critical, 1 high, 9 moderate) | 0 |
| `docs-site/` | 43 (17 critical, 4 high, 22 moderate) | 0 |

The After column was tested on a copy of each lockfile. On 2026-12-12 that lockfile also went through an install, the typecheck, the tests and a build in a container on Node 26.15.0; Task 29 has the result. No lint, no image build and no run on Node 24 yet; that is this brief's job.

| Package | Now | To | Where | Why |
|---|---|---|---|---|
| `better-sqlite3` | 13.0.3 | 13.2.0 | `server/package.json` | SQLite 3.54.1, prebuilt bindings (no install script needed), a fix for a start that can hang on a DNS lookup |

Add to `overrides` in `docs-site/package.json` (the block may not exist yet):

```json
{
  "@docusaurus/core": {
    "tinypool": "^2.1.2"
  },
  "serialize-javascript": "^7.0.5",
  "postcss-selector-parser": "^7.1.6",
  "sockjs": {
    "uuid": "^11.1.1",
    "websocket-driver": "^0.8.3"
  },
  "css-what": "^8.1.0",
  "typedoc": {
    "minimatch": "^11.0.12"
  }
}
```

- `@docusaurus/core`: `tinypool`, **critical**: code execution through polluted worker options, in the docs' build
- `serialize-javascript`: code execution through a crafted object, in the docs' build
- `postcss-selector-parser`: a crafted selector overflows the parser, in the docs' build
- `sockjs`: the docs' dev server (`websocket-driver`, **critical**, `uuid`)
- `css-what`: a crafted CSS selector overflows the parser, under the docs' build tools
- `typedoc`: a crafted pattern exhausts `minimatch`, under the API reference generator

These follow inside the ranges the lockfile already allows: `cross-spawn` 7.1.2, `css-what` 8.1.0, `glob` 14.0.9, `http-proxy-middleware` 2.0.12, `image-size` 2.3.0, `minimatch` 11.0.12, `serialize-javascript` 7.1.5, `terser` 5.51.4, `tinypool` 2.2.0, `uuid` 11.1.1, `websocket-driver` 0.8.3, `ws` 7.5.15 and 8.23.2.

| Image | Now | To | Why |
|---|---|---|---|
| Node, in `infrastructure/Dockerfile`, `infrastructure/docker-compose.stand-in.yml` | 24.22.1 | 24.24.0 | two security releases (2026-11-10 and 2026-12-07): faults in the HTTP parser, HTTP/2 and TLS that a request can reach |

## Decisions

All settled. None is open.

- **The docs overrides were tried here already.** On 2026-12-12 a copy of `docs-site` was built with and without them: both finished with the same 116 files, and only webpack's internal numbers and their hashes differed.
- **Node 26 comes next, in Task 29.** 24.24.0 is the safe stop on the way, and the fallback. Built in one run, the two need one image build, after Task 29.
- **If one new version breaks something a small change can't fix, leave that one at its old version**, finish the rest, and say so in the outcome and in a todo. Nothing here is worth a rewrite.
- **Never `npm audit fix --force`.** What it offers here are downgrades.

## What to do

1. House-style first, as its own commit: `npm run house-style:sync -- house-style-v1.9.0`, then `eslint` 10.17.0 and `typescript-eslint` 8.75.0 in the `package.json` beside it. Fix what the newer lint finds without lowering a rule.
2. Set the versions and the overrides above in each folder of the first table. Then `npm install --ignore-scripts`, and `npm update --ignore-scripts tinypool serialize-javascript postcss-selector-parser uuid css-what websocket-driver minimatch glob image-size`, because a plain install keeps the old copies the lockfile already holds. Then `npm audit fix --ignore-scripts`.
3. Install scripts: `npm install-scripts ls`, then `npm install-scripts deny better-sqlite3`. Version 13 ships its binding, so it needs no approval; delete an old `better-sqlite3@...: true` line from `allowScripts`. Then `npm ci`, which has to pass with `strict-allow-scripts=true`.
4. The image, as its own commit: the new Node in the files named above. Then `grep -rn '24\.22\.1\|bookworm' --include='*.md' docs corpus/wiki README.md`: change the lines that say what runs today, and leave the dated ones.
5. Run `npm run check` at the root, and the docs build in `docs-site`.
6. Don't build the image: the controller does that after the hand-back.

## Files you OWN

- `package.json` and `package-lock.json` in the folders above
- `vendor/house-style/`, through the sync only
- `infrastructure/Dockerfile`, `infrastructure/docker-compose.stand-in.yml`
- `corpus/wiki/status.md`, the pages that name a version, `corpus/log.md`

## Files you must NOT touch

- The app's source, except where a new version's types or lint force a change. Name each one in the outcome.
- The lint rules and the compiler's flags, and any `.env`

## Acceptance

- `npm audit` reports 0 in every folder of the first table, and `npm ci` passes with install scripts still blocked.
- The checks of the last step all exit 0, and the docs build reports no broken link.
- The controller's image build passes, its container answers its health check, and `node --version` in it says v24.24.0.
- The outcome names the owner step: deploy `wicket` and its docs.
- `bash corpus/lint.sh` is clean.

## Outcome (2026-12-14)

Built in 9bb7c1d, the dependency commit after it and the image commit after that (see `git log`).

- House-style 1.9.0 synced; `eslint` 10.17.0 and `typescript-eslint` 8.75.0. The newer lint found nothing new (53 warnings, all non-null assertions that were there before; 0 errors), and `check-base-ui` reports 0 errors.
- `better-sqlite3` 13.2.0 (lockfile: 13.2.0). The docs overrides went into `docs-site/package.json` as listed; `npm update` and `npm audit fix` (no `--force`) brought the transitive packages up.
- `npm audit`: root 0, `docs-site` 0 (was 11 and 43).
- Install scripts: `npm install-scripts ls` reports nothing unreviewed in either folder. `package.json` already had `better-sqlite3: false` in `allowScripts` and no old `true` line, so there was nothing to change; `npm ci` passes in both folders with `strict-allow-scripts=true`.
- Image: `node:24.24.0-alpine` in `infrastructure/Dockerfile` (three stages) and `infrastructure/docker-compose.stand-in.yml`. The one `24.22.1` left in the docs is a dated owner step in `wiki/status.md` and stays.
- Typedoc kept the `minimatch` ^11 override and the docs build works.
- No app source changed.

**Checks run:** root `npm run check` exit 0 (19 test files, 230 tests); `npm run docs` in `docs-site` exit 0, no broken link; `npm ci` in both folders exit 0; `npm audit` 0 in both. **Skipped:** image build, health check and `node --version` in it (the controller's step).

**Owner steps:** from the vps-deploy checkout, once for Task 28 and Task 29 together: `node cli.ts wicket server`, then `node cli.ts wicket-docs deploy`.

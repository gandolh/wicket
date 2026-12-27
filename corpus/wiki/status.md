---
summary: Snapshot as of 2026-12-27, per area. Designed in a grill with the owner and built the same day, briefs 01-08 (queue and jobs API, the cloud call, sign-in with admin routes and /metrics, the queue page, the container and owner setup, the image smoke-tested locally, README and docs with a Docusaurus docs site, and Ollama Cloud only with the backup dropped); live since 2026-11-05. The owner's steps in order (Ward registration, secrets, push and deploy with vps-deploy's wicket stack, the account, pointing just-a-bot at it, the docs stack, running Ward's local seed); one open question (the docs site as a separate package); brief 10 built 2026-11-11 (the house-style harness: vendored house-style configs, Prettier at 120, typed ESLint, npm run check and check:fast; ready for deploy); brief 11 built 2026-11-11 (Base UI by the conventions: ConfirmDialog and RadioGroup under components/ui, jsdom test; ready for deploy); brief 13 built 2026-11-11 (the server in the code structure: server.ts, config.ts, plugins, features, zod route schemas, check-structure strict; ready for deploy); brief 12 built 2026-11-11 (the web app to Tailwind, the Light / Dark / System switch, the shared token names; ready for deploy); brief 14 built 2026-11-13 (the redesign "Live beside the log": plum accent, Reddit Sans and Mono, two columns at 1280, every screen restyled; ready for deploy, `docs/images/` not retaken); brief 15 built 2026-11-19 (ward-auth 1.1.0 vendored; Link Ward asks for the current password; ready for deploy); brief 16 built 2026-11-24 (WICKET_CLOUD_THINK, the reasoning level, unset sends today's body; ready for deploy, the owner picks the level after a before-and-after).; brief 17 built 2026-11-24 (npm run check green again: design/** ignored by knip, six unused exports unexported; no deploy).; brief 19 built 2026-11-24 (a reply that only reasoned fails as thinking-only, not empty; ready for deploy).; brief 21 built 2026-11-24 (Wicket enforces the answer's format: plain, json or a JSON schema, one retry, then format_mismatch; records count calls, database schema 3; ready for deploy).; brief 20 built 2026-11-24 (an opt-in live check of format against Ollama Cloud; ready for test, the owner runs it once and pastes the output).; brief 22 built 2026-11-26 (the colour mode is kept under `wicket.theme`, the bare `theme` read once to carry an old choice over; ready for deploy, web build only).; brief 24 built 2026-12-05 (the docs name just-a-bot as the only caller, ro-housing having dropped Fill the gaps; docs site only).; brief 25 built 2026-12-05 (a third compose file runs the stand-in cloud beside the API, so the local check sees a call answered with no key; nothing on the box changes).; brief 26 built 2026-12-05 (the unslop pass: one Clear queue line, curly apostrophes on 15 UI lines, the rest kept; ready for deploy, web build only).; brief 28 built 2026-12-14 (security updates: better-sqlite3 13.2.0, docs overrides, house-style 1.9.0, image on Node 24.24.0; npm audit 0; ready for deploy with brief 29); brief 29 built 2026-12-14 (Node 26.15.0 and npm 11.21.3: .nvmrc, engines, @types/node 26.6.12, image on node:26.15.0-alpine; ready for deploy with brief 28); brief 33 built 2026-12-22 (house-style 1.11.1, a checked model of the queue in the verify-queue skill, docs/user-flows.md; three bugs found and filed as briefs 34 to 36; no deploy); brief 34 built 2026-12-22 (Force close names the ticket it ends; ready for deploy); brief 35 built 2026-12-22 (an optional Idempotency-Key leads a call sent again to its first ticket; ready for deploy, gains nothing until just-a-bot sends it); brief 36 built 2026-12-22 (the last ticket number is written down when given, database schema 4; ready for deploy); brief 37 built 2026-12-24 (the queue page goes on behind a slow answer and says so when none comes, every request of the page ends after 10 seconds; ready for deploy, web build only); brief 38 built 2026-12-24 (a failed call keeps one word that says why, shown after Failed in Recent calls, database schema 5; ready for deploy).; brief 39 built 2026-12-24 (the docs site's parse5 at 8.1.1, its audit names domutils alone; ready for deploy, docs site only).; brief 40 built 2026-12-24 (the docs build takes domutils 4.1.2 through a small folder package of our own, both docs-site audits at 0, the built files unchanged; goes with the next docs deploy).; brief 41 built 2026-12-24 (an open page keeps its list when the server sends a failure word it doesn't know; ready for deploy, web build only).; brief 42 built 2026-12-24 (a slow schema is kept as slow-schema and a null body as bad-answer, old rows unchanged; ready for deploy, server and web).; brief 45 built 2026-12-25 (the polling hook loses a line that did nothing; ready for deploy, web build only).; brief 43 built 2026-12-25 (Recent calls says Slow schema for a call whose schema took too long to check; ready for deploy, web build only).; brief 44 built 2026-12-25 (less space beside each cell of Recent calls, so a long row isn't cut from 1200 px up; still cut in two narrower ranges; ready for deploy, web build only).; brief 47 built 2026-12-27 (two tests hold that a refresh, or a return to the tab, between two looks starts no second chain of polls; no deploy).; brief 46 built 2026-12-27 (Recent calls is a table only from a card of 712 px, the list below that, so a long row isn't cut in the two narrower ranges either; ready for deploy, web build only).
updated: 2026-12-27
---

# Status

_2026-11-04_. The owner settled the design in a grill
([decisions.md](decisions.md)) and briefs 01 to 05 built it the same day.
Brief 06 built the images and ran them locally, brief 07 brought the README
and `docs/` to the estate's standard with a docs site, and brief 08 made
Wicket cloud only: the owner dropped the backup model once the Ollama image
turned out to be 6.55 GB. **Live since 2026-11-05.** What a deploy needs is in
`docs/owner-setup.md`.

## By area

- **Queue, jobs API, tokens, records** (brief 01). One in-memory FIFO queue,
  one job at a time, tickets from the highest number given out plus one (brief 36);
  `POST`/`GET`/`DELETE /v1/jobs` with long-polling; per-app tokens from
  `WICKET_APP_TOKENS`; records with no text ([api.md](api.md)). A failed one
  keeps one word that says why (brief 38), a schema stopped at its time limit
  and a `null` body from the cloud included (brief 42).
- **The cloud call** (briefs 02 and 08). Ollama Cloud only; a failure, or no
  key, ends the job `failed` with the reason and the next ticket runs
  ([providers.md](providers.md)). `result` is `{ text, model }`. Tested with
  stub servers. `WICKET_CLOUD_THINK` (brief 16) sends a reasoning level;
  unset sends none; the owner picks it after comparing run times. A reply
  that only reasoned fails as `thinking-only` (brief 19, 2026-11-24).
  Wicket checks a `"json"` or schema answer and asks once more when it is
  wrong, then fails as `format_mismatch` (brief 21, 2026-11-24).
- **Sign-in, admin routes, /metrics** (brief 03). The vendored ward-auth
  0.7.0 guards the admin routes; app tokens guard the job routes; sessions may
  force close and clear, with an Origin check; `/metrics` refused through a
  proxy ([sign-in.md](sign-in.md)).
- **Queue page** (brief 04). Now serving, the running call, the waiting
  tickets, calls per app and recent calls; Force close and Clear queue behind
  a confirm dialog. A request that gets no answer ends after 10 seconds
  (brief 37). A failure word that the page doesn't know shows "Failed" alone
  (brief 41), and a schema that took too long says "Slow schema" (brief 43).
  Recent calls takes 12 px beside each cell (brief 44) and is a table from a
  card of 712 px, a list below that, so a long row isn't cut (brief 46). A
  model or app name longer than today's can still be.
- **Container and owner setup** (briefs 05, 06, 08). One container,
  `wicket-api`, on loopback 8808; the image is about 210 MB. Built and run
  locally as the compose project `wicket-smoke`: with the backup on 2026-11-04
  (brief 06: a call answered, sign-in, Clear queue, Force close, `/metrics`),
  then cloud only (brief 08: with no key a job ends `failed` saying so, and
  the next ticket runs). `docs/owner-setup.md` is the deploy's whole brief.
  "Sign in with Ward" wasn't walked: Ward's local seed hadn't been run.
- **README, docs, docs site** (brief 07, captures retaken in 08). A landing
  README with captures against a stand-in cloud (a dummy account and dummy
  calls), `docs/getting-started.md`, `docs/architecture.md` with a diagram,
  and `docs-site/`: Docusaurus over the wiki and `docs/`, base `/wicket/docs/`. It is a separate package, not a workspace
  ([open-questions.md](open-questions.md)). It takes `domutils` through a small
  layer of our own (brief 40, [decisions-docs-site.md](decisions-docs-site.md)).

86 tests; typecheck, lint and the docs build clean (2026-11-04).

- **A checked model of the queue** (brief 33, 2026-12-22). The
  [verify-queue skill](../../.claude/skills/verify-queue/SKILL.md) tries every
  order in which apps, the page and a restart can meet; six rules hold, three
  break ([architecture.md](architecture.md)). `docs/user-flows.md` charts the
  three flows. 243 tests, three of them expected to fail.
- **The house style and the gate** (brief 10, 2026-11-11). The
  `house-style` configs are vendored in `vendor/house-style/` (1.0.0,
  `npm run house-style:sync`); Prettier at width 120 (one reformat commit, in
  `.git-blame-ignore-revs`); `verbatimModuleSyntax` and `erasableSyntaxOnly`;
  the house ESLint config with its six typed rules. `npm run check` (about
  19 s) runs the typecheck, lint, format check, `check:conventions` (knip,
  dependency-cruiser, and the two house-style checkers, `check-base-ui`,
  strict since brief 12) and the tests; `npm run check:fast` (about 6 s) is
  what the Claude Code plugin's Stop hook runs. A root `CLAUDE.md` and
  `.claude/rules/` carry the commands and the area rules. Left as warnings:
  non-null assertions in tests. `no-process-env` (from `eslint-plugin-n`)
  is an error since brief 13.
- **Base UI by the conventions** (brief 11, 2026-11-11). Base UI is imported
  only by `web/src/components/ui/`: `ConfirmDialog` (the confirm, Cancel as
  initial focus, tested under jsdom) and `RadioGroup` (the period filter, a
  segmented pair). `check-base-ui` strict is at 0 for rules 1, 2, 3, 9, 10 and
  11; rule 5 waits for brief 12. 89 tests.
- **The server in the code structure** (brief 13, 2026-11-11). `server.ts`
  listens (close-with-grace, `trustProxy`, `connectionTimeout` 35 s over the
  25 s long poll), `app.ts` builds from the parsed config, `config.ts` is the
  one reader of the environment, the error handler, both guards and the page
  are plugins, and the routes live in `features/` with zod schemas and a
  response schema per status ([architecture.md](architecture.md),
  [decisions-server.md](decisions-server.md)). 107 of 108 captured replies
  are byte-identical; a body-less POST's 400 reads "received null".
  `check-structure` strict at 0. 98 tests.

## Open briefs (planned 2026-11-10)

Five briefs carry the owner's calls of 2026-11-09 (Base UI 1.9.0, Tailwind
v4, enforced conventions), to run in number order: 10 the house style and the
quality harness (Wicket is the proof run; built 2026-11-11), 11 Base UI by the conventions (built 2026-11-11), 12
the web app to Tailwind, 13 the server in the code structure (built
2026-11-11), then 14 a redesign with Hallmark on the estate board (built 2026-11-13). The owner's grilling of 2026-11-10
settled them (vendored house-style, width 120, a Light / Dark / System switch,
the family token names). No bump brief is needed: `@base-ui/react` is
already exactly 1.9.0 and the lockfile resolves it.

## Next (owner)

**Waiting now (2026-12-22):** briefs 34 to 36 (Force close names its ticket, a call can be sent twice, a ticket number
survives a kill). Stop the container, copy `wicket.sqlite`, then `node cli.ts wicket all` (`docs/owner-setup.md` section
12). The list below is the first setup of November, kept for a second machine.

In this order; the details are in `docs/owner-setup.md`.

1. Register Wicket in production Ward (slug `wicket`) and grant your account.
2. Make the secrets: `WARD_OIDC_CLIENT_KEY`, `OLLAMA_API_KEY` (the key
   just-a-bot holds today), `WICKET_APP_TOKENS` (one token per app).
3. Push this repo and deploy with vps-deploy's `wicket` stack, once that
   stack drops the backup container it was written with.
4. Seed your account in the container, then link Ward.
5. Give just-a-bot `WICKET_URL` and its own `WICKET_TOKEN`. ro-housing no
   longer calls Wicket: its rethink of 2026-12-02 dropped Fill the gaps.
6. The docs: add a `DocsStack` for `wicket` in vps-deploy's `app.ts`
   (`docs-site/dist`, `generator: "docusaurus"`), run `npm ci --prefix
   docs-site && npm run docs` here, and `node cli.ts wicket-docs deploy`
   (`docs/owner-setup.md` section 8).
7. For local development only: run Ward's local seed in a terminal
   (`node seed.mjs` in `wzd_auth`'s `infrastructure/local/`; it lists Wicket
   since 2026-11-04), then walk "Sign in with Ward" with `npm run dev`.
8. For brief 10 (2026-11-11): `git config blame.ignoreRevsFile
   .git-blame-ignore-revs` in your checkout, and the deploy, `node cli.ts
   wicket deploy` from vps-deploy. Nothing behaves differently; it ships the
   lint fixes.
9. For brief 13 (2026-11-11): the same `node cli.ts wicket deploy`. It
   builds the image, whose `CMD` is now `node server/dist/server.js`; check
   that the `wicket-api` container turns healthy, and note the image size
   (about 210 MB before). The image wasn't built locally.
10. For brief 18 (2026-11-24): `node cli.ts wicket server`. The image's build
    stage installs only the server, on `node:24.22.1-alpine`; the image that
    runs is the same within a megabyte.
11. For brief 19 (2026-11-24): `node cli.ts wicket server`. A reply that
    only reasoned now fails as `thinking-only` instead of `empty`.
12. For brief 21 (2026-11-24): `node cli.ts wicket server`, check that
    `wicket-api` turns healthy, then one `/ask` in just-a-bot
    (`docs/owner-setup.md` section 10). The database moves to schema 3.
13. For brief 20 (2026-11-24), after that deploy: run the live check of
    `format` once and paste its output on the ticket
    (`docs/owner-setup.md` section 11).
14. For brief 22 (2026-11-26): `node cli.ts wicket deploy` (the web build only,
    no server restart). On the first load after it, Wicket takes the mode last
    picked in any app, once; from then on it keeps its own.
15. For brief 24 (2026-12-05): `node cli.ts wicket-docs deploy` (the docs site
    only). The guide's examples and steps 9 and 10 name just-a-bot alone.
16. Brief 25 (2026-12-05) needs nothing on the box: the local check in
    `docs/owner-setup.md` section 4 can add
    `infrastructure/docker-compose.stand-in.yml` to see a call answered with no
    key. The docs deploy above publishes it.

The six calls the first build made on its own were all kept by the owner on
2026-11-04. One call waits in [open-questions.md](open-questions.md): the
docs site as a separate package.

## Todos

- [Unslop the UI](../todos/unslop-the-ui.md) (2026-12-01): promoted and built 2026-12-05 as
  [brief 26](../briefs/done/26-unslop-the-ui.md); deploy with `node cli.ts wicket deploy`.
- Of the older ones, none is open. The last one became brief 09 on 2026-11-06 and was built on
2026-11-09: @fastify/static is pinned at 10.1.10 (the owner lifted the
2026-11-18 date gate and chose the version brief-board ships). Not deployed;
the owner runs `node cli.ts wicket all` from vps-deploy.

## [2026-11-11] done | Brief 12: the web app to Tailwind

The page's 626-line stylesheet became utilities on the JSX plus one stylesheet, `web/src/styles/index.css` (tokens in
`@theme`, three base rules). The token names are the small tools' shared list ([decisions.md](decisions.md)). A
Light / Dark / System switch is on the account page, light on a first visit. `check-base-ui` and `better-tailwindcss`
(unknown classes, deprecated classes, class order) run strict in `npm run check`; 107 tests, 3 Playwright specs. Not
pushed or deployed. See [briefs/done/12-the-web-app-to-tailwind.md](../briefs/done/12-the-web-app-to-tailwind.md).

# Log

## [2026-11-04] decision | Design settled in a grill with the owner

Wicket is one service on the VPS that every app uses for LLM calls: it holds
the Ollama key, queues calls first come first served, and runs one at a time,
on Ollama Cloud first and a small backup model on the box when the cloud
fails. Tickets and now serving, an in-memory queue, records with counts and
timings only, a queue page with force close and clear queue, sign-in like
brief-board, per-app tokens, `/wicket` and `/wicket-api` on port 8808, and a
loopback-only `/metrics`. See [wiki/decisions.md](wiki/decisions.md) and the
contract in [wiki/api.md](wiki/api.md).

## [2026-11-04] todo | Corpus bootstrapped, briefs 01 to 05 filed

Wrote the wiki spine (overview, architecture as planned, decisions, glossary,
the API contract, status, open questions) and five briefs: the queue and jobs
API, the providers, sign-in with the admin routes and metrics, the queue page,
and the containers with the owner's setup. Details the build picked on its own
(one secret for the app tokens, a 200-job cap, answers kept 10 minutes, a
strict body, records kept forever) wait for the owner in
[wiki/open-questions.md](wiki/open-questions.md). Filed the todo to score the
backup model on a quiet machine.

## [2026-11-04] done | Brief 01: the queue, the jobs API, app tokens and records

The `shared` and `server` workspaces on brief-board's pins (zod moved to the
patched 4.6.7). One in-memory queue runs one job at a time in ticket order,
with cancel, force close, clear, a 200-job cap and long-polling; the job routes
take per-app tokens from `WICKET_APP_TOKENS`; records keep counts and timings
only, proved by a test that searches every table, the raw file and a
trace-level log for the prompt and the answer. No provider yet. See
[briefs/done/01-queue-and-jobs-api.md](briefs/done/01-queue-and-jobs-api.md).

## [2026-11-04] done | Brief 02: the cloud, the backup, and falling back

The runner asks Ollama Cloud (`gpt-oss:120b`) and, on any failure but a
cancel, the backup Ollama (`gemma3:1b`, keep-alive `1m`); with no key it goes
straight to the backup. A cancel is told from a timeout by which signal fired,
so a force close never falls back. Tested against stub servers, and once by
hand against a local `llama3.2:1b`. See
[wiki/providers.md](wiki/providers.md) and
[briefs/done/02-cloud-and-backup-providers.md](briefs/done/02-cloud-and-backup-providers.md).

## [2026-11-04] done | Brief 03: sign-in, the admin routes, and /metrics

ward-auth 0.7.0 vendored into `server/vendor/ward` with the Ward repo's own
script (no change in that repo). Sessions guard `/v1/queue` (force close,
clear) and `/v1/records`; app tokens guard `/v1/jobs`, and neither opens the
other's routes. Unlike brief-board, sessions may write, with an Origin check
on the two POSTs. `/metrics` serves Prometheus text and is refused through a
proxy. See [wiki/sign-in.md](wiki/sign-in.md) and
[briefs/done/03-sign-in-admin-routes-and-metrics.md](briefs/done/03-sign-in-admin-routes-and-metrics.md).

## [2026-11-04] done | Brief 04: the queue page

The React page at `/wicket/` behind brief-board's sign-in shell: now serving,
the running call with Force close, the waiting tickets with Clear queue (both
behind a Base UI confirm dialog), calls per app for 24 hours or 7 days, and
recent calls. The server serves the built page for `npm start`. Walked through
in a browser against a stand-in Ollama: both buttons ended the callers' jobs as
`cancelled`. Filed a todo to move `@fastify/static` to 10.1.9 once it is two
weeks old. See [briefs/done/04-the-queue-page.md](briefs/done/04-the-queue-page.md).

## [2026-11-04] done | Brief 05: the containers, the owner's setup, the README

`infrastructure/` holds the API's Dockerfile and a compose file with the
backup `wicket-ollama` (`ollama/ollama:0.24.0`, 1300 MB, one core, keep-alive
1m); neither was built, since Docker wasn't reachable. `docs/owner-setup.md`
is everything the vps-deploy stack needs (ports, routes, env and secret names,
the backup's caps, the model pull, the Prometheus scrape) and the owner's
steps; the README follows brief-board's shape. All five briefs are done. See
[briefs/done/05-container-and-owner-setup.md](briefs/done/05-container-and-owner-setup.md).

## [2026-11-04] decision | The owner keeps the six calls the first build made

The owner kept all six calls from [wiki/open-questions.md](wiki/open-questions.md),
which is empty again:

- **The app tokens in one secret**, `WICKET_APP_TOKENS=app=token,...`, rather
  than hashed tokens minted into SQLite. Now a decision.
- **At most 200 waiting calls**, the 201st answered `503 queue_full`, rather
  than no cap or a cap per app. Now a decision; already in the contract.
- **A strict request body**: an unknown field is a 400. Now a decision;
  already in the contract.
- **Answers kept 10 minutes** in memory after a job ends. Easy to change and
  already in [wiki/api.md](wiki/api.md), so not a decision.
- **Records kept forever**, no pruning. Easy to add later, so not a decision;
  noted in [wiki/architecture.md](wiki/architecture.md).
- **The backup's context length** stays at Ollama's default until the scoring
  todo measures real listings; noted in [wiki/providers.md](wiki/providers.md).
  The todo stays open for a quiet machine.

## [2026-11-04] done | Brief 06: the images build and run locally

Docker Desktop answered, so both images were built and run together for the
first time, as the compose project `wicket-smoke`, with a new local override
that reuses the machine's own Ollama model store read-only instead of pulling
a model. Health, a seeded dummy account, a call answered by the backup with
`backup: true`, Clear queue and Force close from the page, and `/metrics` all
passed; nothing in the images had to change. Measured: the API image 206 MB
and about 40-50 MB of memory; the upstream Ollama image 6.55 GB, mostly GPU
libraries, now an open question. "Sign in with Ward" wasn't walked: Ward's
local seed hadn't been run. Filed brief 07 (README, docs, docs site). See
[briefs/done/06-images-build-and-run-locally.md](briefs/done/06-images-build-and-run-locally.md).

## [2026-11-04] done | Brief 07: README, docs/ and a docs site

The README follows the estate's standard with captures from brief 06's
container run (a throwaway account, dummy calls); `docs/` gained
getting-started, an architecture page with a diagram, and an index;
owner-setup's local-development section moved into getting-started and it
gained the docs stack step. `docs-site/` is a Docusaurus site over the wiki
and `docs/`, with TypeDoc over `shared`, built once with `npm run docs`. It is
a separate package with its own lockfile rather than a workspace, so the API
image's build stays as checked (an open question). Deploying it waits for a
docs stack in vps-deploy. See
[briefs/done/07-readme-docs-and-docs-site.md](briefs/done/07-readme-docs-and-docs-site.md).

## [2026-11-04] decision | Ollama Cloud only: the backup model is dropped

Shown that the official `ollama/ollama` image is 6.55 GB and the VPS had
7.1 GB free of 38 GB, the owner answered: "ollama cloud only, drop any ollama
local briefs or idea". Rejected: a slim CPU-only image of our own, and the
official image once vps-deploy frees 3.9 GB. The two backup decisions are
marked superseded in [wiki/decisions.md](wiki/decisions.md), the open
question about the image's size is closed, and the todo to score gemma3:1b
is deleted.

## [2026-11-04] done | Brief 08: Wicket uses Ollama Cloud only

The backup provider, its settings and the fallback are gone. A cloud failure,
or a missing key, ends the job `failed` with the reason and the next ticket
runs. `result` is `{ text, model }`; the provider left the records (a new
migration drops the column), the metrics and the page. The compose file has
one service, `wicket-api`; the image rebuilt and ran with no key, and a job
failed with the no-key reason. The docs and captures follow (the captures
against a loopback stand-in for the cloud). See
[briefs/done/08-ollama-cloud-only.md](briefs/done/08-ollama-cloud-only.md).

## [2026-11-06] todo | Brief 09: @fastify/static to 10.1.9, not before 2026-11-18

Promoted from the todo `update-fastify-static` at the owner's ask, with a
start date: 10.1.9 came out on 2026-11-04 and waits until 2026-11-18.
brief-board gets the same bump as a brief of its own.

## [2026-11-09] brief | Brief 09 built early: @fastify/static 10.1.10

The owner lifted the 2026-11-18 date gate on 2026-11-09 and chose 10.1.10, the
version brief-board ships. Pinned exactly; `glob` moved to 14.0.4 and the
GHSA-3g3m-2fjr-6pw4 finding is gone. 86 tests pass. `npm audit` still shows 10
moderate findings in the dev-only `typescript-eslint` chain. Not deployed. See
[briefs/done/09-fastify-static-moves-to-10-1-9.md](briefs/done/09-fastify-static-moves-to-10-1-9.md).

## [2026-11-10] todo | Briefs 10-13: the owner's three calls of 2026-11-09, as four briefs

The owner decided on 2026-11-09 that every web app gets Base UI 1.9.0, is
styled with Tailwind v4 as a whole, and has its conventions enforced in the
repo. Four briefs, in order: 10 the house style and the quality harness
(Wicket is the proof run for the skills library's house-style brief; Prettier
churn 0.8% of lines at width 130, 58 non-null assertions of which 51 are in
tests, 5 typed-lint findings of which 4 are false); 11 Base UI by the
conventions (one wrapper to move, one native select to decide; no version bump
is needed, the pin and the lockfile are already 1.9.0); 12 the web app to
Tailwind (544 lines of CSS, and the token names Wicket, the-board and lantern
share); 13 the server in the code structure (nine routes, `server.ts`,
feature folders, route and response schemas). Findings that change the
estate's assumptions are in each brief: a declared 401 response schema turns
the Ward guard's reply into a 500, `connectionTimeout` cuts a long poll, and
the code-structure checker's pattern misses parsing done through a helper.
Nothing was changed outside `corpus/`.

## [2026-11-10] brief | Briefs 10-13 revised to the owner's answers; brief 14 added

The owner's grilling of 2026-11-10 answered the open questions the briefs were
built on. Brief 10: `house-style` is vendored (no git dependency, so the
Dockerfile is untouched), Prettier width 120 (68 lines in 20 files, the
one-off reformat), `!` is an error in source and a warning in tests (no `nth`
helper). Brief 11: the period filter becomes a `RadioGroup` and jsdom comes in
for `ConfirmDialog`, the one wrapper with logic. Brief 12: token names
`page`, `surface`, `ink`, `accent`, `line`, `danger` (no `bg-bg`), a Light /
Dark / System switch on `data-theme` (light first), the 14 px on `body`,
`max-sm:` for the phone, "close enough" parity. Brief 13: the start command is
Wicket's own (Q1), the three test decorators go (plugin options instead), and
the 25 s long poll keeps its `connectionTimeout` of 35 s. Brief 14 is new: a
redesign with Hallmark on the estate board. Work happens on `main`, with no
PRs. Nothing was changed outside `corpus/`.

## [2026-11-11] done | Brief 10: the house style and the quality harness

Wicket is the first repo on the house-style harness, the proof run for the
skills library's brief 27. The `house-style` configs are vendored at 1.0.0
(`vendor/house-style/`, `npm run house-style:sync`) with their twelve tools
pinned; Prettier at width 120 reformatted 68 lines in 20 files in one commit,
listed in `.git-blame-ignore-revs`; `verbatimModuleSyntax` and
`erasableSyntaxOnly` are on (three parameter properties became fields); the
house ESLint config with its six typed rules found 13 errors, all fixed or
lowered as decided. `npm run check` (about 19 s) and `npm run check:fast`
(about 6 s) are the gate; `check:conventions` runs knip, dependency-cruiser
(here rather than in brief 13, the controller's call) and the two
house-style checkers, both `--warn-only` until briefs 12 and 13. A root
`CLAUDE.md` holds the commands and the hard rules moved out of
`corpus/CLAUDE.md`, and `.claude/rules/` the area rules. Re-measured at
`e3b32f6`: the brief's counts held, except a fifth `process.env` read
(`docs/images/stand-in-cloud.mjs:14`). Against the brief's scratch config, brief 27's final
config needs no `allowDefaultProject` (tool configs and JavaScript lint
untyped), turns `vitest/no-conditional-expect` off (so the brief's two test
findings vanish), and adds `no-explicit-any`, `ban-ts-comment` and
`no-warning-comments` with `location: "start"`, none of which finds anything
here. The reformat's `git diff -w` is not
empty (rewrapped lines); the esbuild bundle compare differs in one file,
`web/src/QueuePage.tsx`, with the same rendered text. Ten findings went back
to brief 27. Not pushed or deployed. See
[briefs/done/10-the-house-style-harness.md](briefs/done/10-the-house-style-harness.md).

## [2026-11-11] done | Brief 11: Base UI by the conventions

`ConfirmAction` moved to `web/src/components/ui/ConfirmDialog.tsx` with
`initialFocus` on Cancel; the period `<select>` became a segmented Base UI
`RadioGroup` (`components/ui/RadioGroup.tsx`, props general for brief 12's
theme control); `ConfirmDialog` has a jsdom test (`jsdom` and Testing Library,
pinned). `check-base-ui` strict reports 0 for rules 1, 2, 3, 9, 10 and 11;
rule 5 (the plain stylesheet) is brief 12's. The decision on the filter is in
[wiki/decisions.md](wiki/decisions.md). A Playwright pass against stubbed
queue data showed no visible change but the filter. Not pushed or deployed. See
[briefs/done/11-base-ui-by-the-conventions.md](briefs/done/11-base-ui-by-the-conventions.md).

## [2026-11-11] done | Brief 13: the server in the code structure

The server follows the skills library's code-structure skill. `index.ts` became `server.ts`, the only file that listens: it loads `.env` and the settings through `config.ts`, builds the app with the logger, `trustProxy` (loopback plus `AUTH_TRUSTED_PROXIES`) and the timeouts, and wires close-with-grace. `connectionTimeout` is 35 s, above the 25 s long poll. `buildApp(config, options)` registers the zod compilers, then the error, auth and app-tokens plugins, the features `health`, `metrics`, `jobs`, `queue` and `records`, then the page plugin. Every route declares its zod schemas from `shared/`, with a response schema for each status its handler sends and never a 401. The three test decorators are gone; tests pass handles to `buildApp`. `check-structure` went from 21 findings to 0 and runs strict, with `GET /` excepted; dependency-cruiser fails a cross-feature import. 98 tests, 89 before.

The before-and-after comparison: 108 replies captured through `inject()` (every route in every job state, each refusal, 20 bad requests, the sign-in replies and the page's paths), compared after every step. 107 stayed byte-identical. One changed on purpose: a `POST /v1/jobs` with no body now answers `request: Invalid input: expected object, received null` where it said `received undefined`, with the same 400 and `invalid_request`. No field dropped, so the response schemas found no leak. Dropping `waitMs` from the records schema once changed the two records replies, which shows the schemas are live.

On a real socket, `?wait=25` answered after 25.0 s. A SIGTERM during a held poll first ended at close-with-grace's 5 s delay with exit 1 and nothing recorded, because the queue was cancelled in `onClose`, after Fastify waits for requests in flight; the queue now closes in `preClose`, and the poll answers `cancelled` at once. The why is in [wiki/decisions-server.md](wiki/decisions-server.md). Not pushed or deployed; the image wasn't built here (local Docker fails). See [briefs/done/13-the-server-in-the-code-structure.md](briefs/done/13-the-server-in-the-code-structure.md).

## [2026-11-11] done | Brief 12: the web app to Tailwind, a theme switch, the shared tokens

`web/src/styles.css` (626 lines, 101 `className` lines) is gone: Tailwind 4.3.5 and `@tailwindcss/vite`, `clsx`,
`tailwind-merge`, one stylesheet at `web/src/styles/index.css`. Decisions in [wiki/decisions-web.md](wiki/decisions-web.md):
the page is Tailwind, with the family token names, and the theme is Light / Dark / System, light first. The light
screenshots at 1280 and 390 px (24 states each, stubbed API, frozen clock) match the old page to the pixel apart from the
account page, which gained the theme switch and drifts 1 to 2 px under the heading. Built CSS 7,572 bytes (2,228 gzip)
before, 19,327 (4,808) after; JS 387,804 (118,089) before, 420,999 (129,297) after, of which `tailwind-merge` and `clsx`
are most. See [briefs/done/12-the-web-app-to-tailwind.md](briefs/done/12-the-web-app-to-tailwind.md).


## [2026-11-13] approved | Brief 14: the redesign direction "Live beside the log"

The owner approved the redesign direction "Live beside the log" on the estate redesign board, with every question on the board standing as proposed: the queue page becomes two columns at 1280 (Now serving and Running merged into one card beside the log), and the accent moves from blue to plum. The build follows, tokens first, then one screen per commit.

## [2026-11-13] done | Brief 14: the redesign "Live beside the log"

The queue page is two columns at 1280: Now serving and Running are one card (the numeral, Running's four facts in a 2 x 2
grid, Force close as a danger tint at its foot), with Waiting under it and the log (Calls per app, Recent calls) beside
it. The accent moved from blue to plum `#7d2668`; Reddit Sans and Reddit Mono (`@fontsource`, 5.3.0) replaced the system
stack; radii are 8 and 10. Every screen was restyled, the undrawn ones (sign-in, account, the gate, the Clear queue
dialog) with the same tokens. A failed call's Model and Ran cells read `not started` where they printed `None`. Contrast
minimums 5.27:1 (text) and 3.05:1 (parts); Playwright checks focus rings, reduced motion and 390 px overflow on 11
screens. At 1280 the build differs from its comps by 0.2% of pixels or less. Not pushed or deployed; `docs/images/` not
retaken. See [briefs/done/14-a-redesign-with-hallmark-on-the-estate-board.md](briefs/done/14-a-redesign-with-hallmark-on-the-estate-board.md)
and [docs/design.md](../docs/design.md).

## [2026-11-19] done | Brief 15: Linking Ward asks for the password

ward-auth 0.7.0 became 1.1.0 in `server/vendor/ward` and `web/vendor/ward`. Link Ward on the account page asks for the
current password beside the button and shows a refusal beside the field. Look-alike usernames are taken by the library
(migration 5 runs at the next boot); Wicket has no register or rename route, so nothing to test there. Not pushed or
deployed. See [briefs/done/15-linking-ward-asks-for-the-password.md](briefs/done/15-linking-ward-asks-for-the-password.md).

## [2026-11-20] maintenance | The redesign's board page copied into the repo

The estate redesign board is a private canvas, so `design/estate-redesign/` now holds a copy of this app's page on it and the build behind it: the directions, the judges' and the controller's rulings, the critique, the token hand-off, the board's notes, the owner's decisions, the proposed screens (as HTML with renders, or as the board's own artboard sources), and today's shots from before the redesign. It is the design record of brief 14, which built it; its README says what each file is. Prettier and the Docker build skip the folder.

## [2026-11-23] research | Odysseus: a reasoning level, and three todos

The owner asked whether the estate can learn from odysseus (a self-hosted AI workspace, AGPL-3.0, read at `dev`
`17ff9ea`; ideas only, nothing copied). Little fits: one model, one call at a time and no stored text rule out most
of it. What carries over is its model-running knowledge: [brief 16](briefs/done/16-the-reasoning-level-as-a-setting.md)
makes gpt-oss's reasoning level a setting (unset sends today's body), and the todo
[name an answer that only thought](todos/name-an-answer-that-only-thought.md). Todos in ro-housing (fence the listing
page as data) and my-personal-skills (lint pages older than their code) came from the same read. See
[research-odysseus.md](wiki/research-odysseus.md).

## [2026-11-23] todo | Check `format` against Ollama Cloud

From the romania-law research (just-a-bot's corpus, `corpus/wiki/research-romania-law.md` there). Ollama's cloud
page says cloud models don't support structured outputs, while Wicket passes `format` through and its tests used
a stub only; ro-housing's fill sends a schema. One live job settles it, on the owner's word. See
[the todo](todos/check-format-against-ollama-cloud.md).

## [2026-11-24] brief | 16 The cloud model's reasoning level as a setting

Built. `WICKET_CLOUD_THINK` (`low`, `medium`, `high`, or unset) puts Ollama's `think` field in the request body;
unset sends exactly the old body, a bad value stops start-up naming the variable. `message.thinking` is never read,
and tests prove it stays out of the result, the log and errors. The API contract is unchanged. Ready for deploy; the
owner compares run times live and picks the level ([providers.md](wiki/providers.md)).

## [2026-11-24] brief | 16 The cloud model's reasoning level as a setting

Built. `WICKET_CLOUD_THINK` (`low`, `medium`, `high`, or unset) puts Ollama's `think` field in the request body; unset sends exactly the old body, and a bad value stops start-up naming the variable. `message.thinking` is never read; tests prove it stays out of the result, the log and errors. The API contract is unchanged. Ready for deploy; the owner compares run times live and picks the level ([providers.md](wiki/providers.md)).

## [2026-11-24] brief | 17 Make `npm run check` green again

Built. `design/**` joins knip's `ignore`; six exports that nothing outside their file imported lost the `export` keyword. No behaviour change, nothing to deploy. `npm run check` exits 0. From [the todo](todos/check-conventions-is-red.md).

## [2026-11-24] todo | Brief 18 from the infra review of 2026-11-24

Filed from the estate's infra review. The image's `deps` stage installs only the server's closure instead of
every workspace (about 66 MB less build cache per cold build on the box), and every base is pinned to
`node:24.22.1-alpine`. The image that runs doesn't change. Ships with `node cli.ts wicket server`.

## [2026-11-24] brief | 18 The image's build stage installs only the server, on a pinned base

Built. `deps` runs `npm ci -w @wicket/server --include-workspace-root` (352 → 288 MB of `node_modules`; the
`deps` stage image 949 → 892 MB), and every stage is on `node:24.22.1-alpine`. The final image is 209 MB (208
before) and turned healthy on scratch data. Ready for deploy: `node cli.ts wicket server`. See
[briefs/done/18-the-images-build-stage-installs-only-the-server.md](briefs/done/18-the-images-build-stage-installs-only-the-server.md).

## [2026-11-24] brief | 19 Name an answer that only thought

Built. A reply whose `content` is blank while `message.thinking` is not fails the job with the fixed "the cloud model
answered with reasoning and no answer", and the log names the kind `thinking-only`; a blank reply with no reasoning
stays `empty`. The reasoning is only checked for being blank, never kept, logged or returned. The API contract is
unchanged. Ready for deploy: `node cli.ts wicket server`. See
[briefs/done/19-name-an-answer-that-only-thought.md](briefs/done/19-name-an-answer-that-only-thought.md).

## [2026-11-24] brief | 21 Wicket enforces the answer's format

Built. `format` is `"plain"` (the default), `"json"` or a JSON schema, and Wicket checks a JSON answer: a system
message asks for JSON only, the answer is unfenced, parsed and validated (ajv 8.20.0), and a wrong one is asked again
once in the same job; still wrong, the job fails as `format_mismatch` with an error that names the path and keyword,
never the answer. `result.text` is the JSON re-serialised. The records count each job's calls (database schema 3).
api.md's contract line changed (`"plain"`). ro-housing needs no change. Ready for deploy: `node cli.ts wicket server`,
then one Fill the gaps. See
[briefs/done/21-wicket-enforces-the-answers-format.md](briefs/done/21-wicket-enforces-the-answers-format.md).

## [2026-11-24] brief | 20 One live check of `format` against Ollama Cloud

Built. `server/src/live-format.ts` (`server/dist/live-format.js` in the image) sends one request that asks for prose
with a JSON schema in `format`, and prints whether Ollama Cloud honoured, ignored or refused it, with the evidence.
Opt-in by `WICKET_LIVE_FORMAT=1`; without it, nothing is sent. Tested against the stub only. Ready for test: the owner
runs it once after `node cli.ts wicket server` and pastes the output; the result then goes into
[providers.md](wiki/providers.md). See
[briefs/done/20-check-format-against-ollama-cloud.md](briefs/done/20-check-format-against-ollama-cloud.md).

## [2026-11-25] todo | Brief 22: the colour mode is kept under Wicket's own key

Filed from the owner's report that the colour-mode picker acts across apps. Wicket and six other apps on the shared
domain keep the choice under the bare `theme` key; it moves to `wicket.theme`, carrying the old value over once.
Ships with `node cli.ts wicket deploy`.

## [2026-11-26] brief | 22 The colour mode is kept under Wicket's own key

Built. The Light / Dark / System choice moves from the bare `theme` localStorage key, shared with every app on the domain,
to `wicket.theme`. When `wicket.theme` holds nothing valid, the boot script in `web/index.html` and the store in
`web/src/lib/theme.ts` read the bare `theme` once (`LEGACY_THEME_KEY`), use it and write it to `wicket.theme`; the bare key
is never written or deleted. Store tests and a Playwright carry-over spec cover it, and the specs that seed the mode write
the new key. brief-board was not updated because brief-board was not available in this session. Ready for deploy:
`node cli.ts wicket deploy` (web build only). See
[briefs/done/22-the-colour-mode-is-kept-under-its-own-key.md](briefs/done/22-the-colour-mode-is-kept-under-its-own-key.md).

## [2026-11-28] decision | The docs site stays its own package

In the owner's grill of open questions, the last entry on open-questions.md was settled as a technical call: the
docs site stays a separate npm package with its own lockfile, which keeps Docusaurus out of the API image's build
stage. Briefs 19 and 21 deployed in the owner's rollout of 2026-11-28 (0ff109a); brief 20's live check is the
owner's next step.

## [2026-12-01] brief | Task 23: Find the AI tells in Wicket's UI text

Filed from the owner's ask of 2026-12-01 to unslop the UIs, one research brief per project with an interface. It reads the UI text against the unslop skill's patterns, presents the findings in `wiki/ui-text.md`, and puts the proposed changes in a todo for the owner's go. No code changes. See [briefs/done/23-find-the-ai-tells-in-the-ui-text.md](briefs/done/23-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-01] brief | Task 23 widened to the look

The owner asked for the look as well as the words. The brief now also runs impeccable's detector over the UI source and reads the main screens against its product slop test; a change to an approved look is an Owner call. Its output moves to `wiki/ai-tells.md` and `todos/unslop-the-ui.md`. See [briefs/done/23-find-the-ai-tells-in-the-ui-text.md](briefs/done/23-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-01] done | Task 23: Find the AI tells in Wicket's UI text and look

Research only. The words are nearly clean (19 findings: 1 Change, 3 Owner, 15 Keep) and the look is clean (detector 0 hits on 34 files; 13 findings: 0 Change, 1 Owner, 12 Keep). The page is [wiki/ai-tells.md](wiki/ai-tells.md); the Change row waits in [todos/unslop-the-ui.md](todos/unslop-the-ui.md) for the owner's go. See [briefs/done/23-find-the-ai-tells-in-the-ui-text.md](briefs/done/23-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-02] todo | Task 24: Wicket's docs name just-a-bot as its only caller

Filed from ro-housing's rethink of 2026-12-02: the owner dropped ro-housing's Saved tab, and with it Fill the gaps, its one call to Wicket. No code names a caller; the owner-setup guide's token examples and steps 9 and 10, the overview, the glossary, api.md's summary and corpus/CLAUDE.md do. Runs once ro-housing's removal is deployed and vps-deploy has trimmed the token pair. See [briefs/done/24-ro-housing-is-no-longer-a-caller.md](briefs/done/24-ro-housing-is-no-longer-a-caller.md).

## [2026-12-04] maintenance | The theme store comes from the vendored theme library

The libraries repository's `theme` 1.0.0 is vendored into `web/vendor/theme/` (my-personal-skills task 59): `web/src/lib/theme.ts` now creates its store with `{ app: "wicket", carryOverBareKey: true }`, and the boot script comes from the `themeBoot` plugin in `web/vite.config.ts` instead of an inline script in `web/index.html`. Same key, same behaviour; the unit test and the theme e2e spec pass unchanged.

## [2026-12-05] done | Task 24: Wicket's docs name just-a-bot as its only caller

ro-housing's brief 45 dropped Fill the gaps, its one call to Wicket. The owner-setup guide's token examples now show one pair, `just-a-bot=<token>`, and say a new caller adds its own; step 9 times about ten `/ask` questions; step 10 checks with one `/ask`. The overview's "Who calls it", the glossary's **App**, api.md's summary and corpus/CLAUDE.md name just-a-bot alone, and the architecture picture lost its ro-housing line. The removal was tried on a Docker copy of the box: with ro-housing's pair gone from `WICKET_APP_TOKENS`, its old token gets 401 and just-a-bot's is answered through a stand-in cloud. See [briefs/done/24-ro-housing-is-no-longer-a-caller.md](briefs/done/24-ro-housing-is-no-longer-a-caller.md).

## [2026-12-05] done | Task 25: The local container check answers calls through the stand-in cloud

`infrastructure/docker-compose.stand-in.yml` adds a `stand-in-cloud` service that runs `docs/images/stand-in-cloud.mjs` and points `wicket-api` at it, over any key in `.env`; the script now takes `HOST` from the environment. `docs/owner-setup.md` section 4 shows the run with it. Checked as written: without the file a call ended `failed` for the missing key, with it `done` with "A stand-in answer.", and a "slow" prompt was still running after 3 seconds. See [briefs/done/25-a-local-check-answers-through-the-stand-in.md](briefs/done/25-a-local-check-answers-through-the-stand-in.md).

## [2026-12-05] done | Task 26: Unslop Wicket's UI text

The owner approved the unslop pass on 2026-12-05, each owner call at its recommendation. The Clear queue dialog's empty-queue line is two short sentences; the 15 UI lines with an apostrophe use the curly one the board drew; "aborts" stays in the Force close dialog and leaves the glossary's `_Avoid_`; the passive lines and the plain account page stay. See [briefs/done/26-unslop-the-ui.md](briefs/done/26-unslop-the-ui.md).

## [2026-12-11] done | Task 27: dependency install scripts run only when approved

5d8865a. house-style 1.7.0: `npm ci` fails on an install script `package.json` has not reviewed. `docs-site`: denied `@swc/core`, `core-js`. root: denied `better-sqlite3`, `esbuild`. See [the brief](briefs/done/27-house-style-1-7-0-install-scripts-run-only-when-approved.md).

## [2026-12-12] todo | Task 28 filed: security updates: Node 24.24.0, SQLite and the docs build

The owner asked for an audit of every dependency, not only npm's, with upgrades where there is a known fault, the end of support or a fix we need. Wicket's image runs a Node two security releases old, and `npm audit` reports 54 findings, 43 of them in the docs site's build. [Task 28](briefs/done/28-security-updates-node-24-24-0-sqlite-and-the-docs-build.md) has the versions, the reasons and the checks. The new versions were only resolved in a copy of the lockfile; nothing was installed or changed here.

## [2026-12-12] todo | Task 29 filed: Node 26.15.0 and npm 11.21.3

The owner asked to move every repo to Node 26, and npm with it. [Task 29](briefs/done/29-node-26-15-0-and-npm-11-21-3-in-the-image-and-locally.md) has the files and the versions; it comes after Task 28. npm 11.21.3 comes with Node 26, and npm 12 waits for Node 27. In a trial run in a container, 7 web tests failed over Node's own `localStorage`; the brief has the cure. No code or version changed here.

## [2026-12-14] done | Task 28: security updates: Node 24.24.0, SQLite and the docs build

House-style 1.9.0, `better-sqlite3` 13.2.0, the docs overrides, and the image on Node 24.24.0. `npm audit` is 0 in both folders. See [the brief](briefs/done/28-security-updates-node-24-24-0-sqlite-and-the-docs-build.md).

## [2026-12-14] done | Task 29: Node 26.15.0 and npm 11.21.3

`.nvmrc`, `engines`, `@types/node` 26.6.12 and the image on `node:26.15.0-alpine`; Vitest runs with Node's own `localStorage` off. 230 tests as before. See [the brief](briefs/done/29-node-26-15-0-and-npm-11-21-3-in-the-image-and-locally.md).

## [2026-12-15] todo | Task 30 filed: the docs site drops TypeDoc

Wicket's audit is clean only through a `typedoc > minimatch ^11` override, which works because `shared/src/` has no subfolder: typedoc's glob calls minimatch's now-private `matchOne` on every subfolder, and the same typedoc failed against four other repos' settings that day. The owner chose to drop typedoc there and here. See [the brief](briefs/done/30-the-docs-site-drops-typedoc.md).

## [2026-12-15] done | Task 30: the docs site drops TypeDoc

typedoc, its minimatch override and the `/wicket/docs/reference/` pages are gone; the audit is 0 without the override. 230 tests as before. Owner step: `node cli.ts wicket-docs deploy` from vps-deploy. See [the brief](briefs/done/30-the-docs-site-drops-typedoc.md).

## [2026-12-21] done | Task 31: the sign-in words, form and origin check come from Ward 1.3.0

ward-auth 1.3.0 vendored in both folders; the messages, the sign-in form hook and `sameOrigin` are Ward's. 230 tests as before. Owner step: `node cli.ts wicket all` from vps-deploy. See [the brief](briefs/done/31-the-sign-in-words-the-sign-in-form-and-the-origin-check-come-from-ward-1-3-0.md).

## [2026-12-21] done | Task 32: house-style 1.10.0, the vendored check and fast check

`vendor/house-style/` is 1.10.0; the gate and the fast check run the vendored scripts and the repo's two copies are gone. No deploy. See [the brief](briefs/done/32-house-style-1-10-0-the-vendored-check-and-fast-check.md).

## [2026-12-22] security | Vite 8.3.8

From 8.3.5. GHSA-p4f5-76q4-ffq7 (critical): a dev server reachable from the network could be made to run code. Only the dev server and the build use Vite, so nothing needs a deploy. `npm run check` and the build pass.

## [2026-12-22] todo | Task 33 filed: a checked model of the queue, and charts of the main flows

My-personal-skills read this repo for code whose steps can happen in more than one order. What qualifies: the queue. The reading left two suspicions, none run yet. The brief also asks for `docs/user-flows.md` and takes house-style 1.11.0. See [the brief](briefs/done/33-a-checked-model-of-the-queue.md).

## [2026-12-22] maintenance | The guards read the matched route

`guardedPath` in `server/src/lib/paths.ts` answers with the route the server matched when that route is under `/v1` or `/auth`, and with the request's own path otherwise. The session guard, the app-token guard and the 401 in the API's shape all ask it, so the two guards agree on every path. 235 tests, up from 230. Owner step: `node cli.ts wicket all` from vps-deploy; `all` because the page of 2026-12-21 waits for a deploy too.

## [2026-12-22] done | Task 33: a checked model of the queue, and charts of the main flows

The [verify-queue skill](../.claude/skills/verify-queue/SKILL.md) models the queue, the apps, the page and a server that goes down. Six rules hold. Three break, each replayed on the real server and filed: Force close can end the wrong ticket (34), a call posted again after a lost answer runs twice (35), and a kill brings ticket numbers back (36). The suspicion that Force close puts two calls on the model didn't come true: `fetch` closes the connection inside `abort()`. `docs/user-flows.md` has the three flows, `vendor/house-style/` is 1.11.1, and `check:conventions` runs `check-models.mjs`. No product code changed and nothing needs a deploy. See [the brief](briefs/done/33-a-checked-model-of-the-queue.md).

## [2026-12-22] done | Task 34: force close ends the ticket it names

`POST /v1/queue/running/cancel` takes `{ id }`, and closes only that ticket. When it had already ended, the page says "Ticket 12 was already over." and the next ticket runs on. A page opened before the deploy sends no id, gets a 400 and says "That didn’t work" until it is reloaded. Owner step: `node cli.ts wicket all` from vps-deploy. See [the brief](briefs/done/34-force-close-ends-the-ticket-it-names.md).

## [2026-12-22] done | Task 35: a call sent again gets its first ticket

`POST /v1/jobs` takes an optional `Idempotency-Key`; an app that posts again after a lost answer gets the ticket it has, and the model works once. The key is per app, in memory, gone with its job. Owner step: `node cli.ts wicket server` from vps-deploy, then a brief in just-a-bot so its client sends the header. See [the brief](briefs/done/35-a-call-sent-again-gets-its-first-ticket.md).

## [2026-12-22] done | Task 36: a ticket number survives a kill

The last number given out is written to a one-row `last_ticket` table before its job joins the line, and a start counts on from the higher of it and the records. A write that fails is a 500 with no ticket. The database moves to schema 4, and an older server refuses it. Owner step: copy the database file, then `node cli.ts wicket server` from vps-deploy. See [the brief](briefs/done/36-a-ticket-number-survives-a-kill.md).

## [2026-12-23] todo | Task 37 filed: the third improvements sweep

This repo was read and run on made-up data, and each finding was checked again in the code before it became a brief.
Nothing was built.

- [Task 37](briefs/done/37-the-queue-page-goes-on-when-an-answer-is-slow-or-never-comes.md), The queue page goes on
  when an answer is slow or never comes: the queue page no longer freezes behind a slow answer, and it says so when no
  answer comes.

## [2026-12-23] todo | Task 38 filed: the third improvements sweep

This one is the owner's answer of 2026-12-23 to the sweep's question: yes, one fixed word for a failed call. The code
it names was read again before filing. Nothing was built.

- [Task 38](briefs/done/38-a-failed-call-says-why-in-one-word.md), waits for its drawing, A failed call says why,
  in one fixed word: a failed call keeps one word from a fixed list that says why, and Recent calls shows it.

## [2026-12-23] unblocked | Task 38: the drawing is approved

The owner saw Recent calls today and as proposed on the design board and approved it as drawn: the word stands beside
"Failed", not in a column of its own. The pictures and their README are in
`design/38-a-failed-call-says-why-in-one-word/`. The words in the pictures were placed by hand, so the task's table
decides which word a failure gets. [Task 38](briefs/done/38-a-failed-call-says-why-in-one-word.md) moved from
`blocked/` to `todo/` and names the drawing.

## [2026-12-24] done | Task 37: the queue page goes on when an answer is slow or never comes

Only the newest poll sets the next timer, so a refresh in the middle of a slow answer no longer starts two chains of polls that end each other. Every request of the page has 10 seconds: a poll that runs out shows today's banner and asks again, and an order that runs out closes its dialog with today's message. `usePolling` and `api.ts` have their first tests. The checked model gave every recorded result and is unchanged. Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only. See [the brief](briefs/done/37-the-queue-page-goes-on-when-an-answer-is-slow-or-never-comes.md).

## [2026-12-24] done | Task 38: a failed call says why, in one fixed word

A failed call's record keeps one word of a closed list of nine (`FAILURE_REASONS` in `shared/src/api.ts`), `GET /v1/records` gives it as `reason`, and Recent calls shows it after "Failed". Failures kept before show "Failed" alone. No text of the cloud or of the request is kept. The word drops under "Failed" where the table is tight, which the drawing doesn't show. The database moves to schema 5, and an older server refuses it until `user_version` is set back to 4. The checked model gave every recorded result and is unchanged. Owner step: `node cli.ts wicket all` from vps-deploy. See [the brief](briefs/done/38-a-failed-call-says-why-in-one-word.md) and [decisions-server.md](wiki/decisions-server.md).

## [2026-12-24] filed | Task 39 and a todo

[Task 39](briefs/done/39-the-docs-sites-parse5-moves-past-its-advisory.md): the docs site's `parse5` moves to 8.1.1 with an override, so its audit names one known package. [A todo](todos/what-the-queue-page-and-reason-tasks-left.md) keeps what the builder of tasks 37 and 38 saw and left.

## [2026-12-24] done | Task 39: the docs site's parse5 moves past its advisory

`parse5` is 8.1.1 in `docs-site/`, by an override under `cheerio` and `hast-util-raw` updated to 9.2.2 in the lockfile. Forcing `parse5` 8 under `hast-util-raw` 9.1.0 dropped text at the end of a raw HTML fragment while the build stayed green, so that override was not kept. The audit now names `domutils` alone. Owner step: `node cli.ts wicket-docs deploy` from vps-deploy. See [the brief](briefs/done/39-the-docs-sites-parse5-moves-past-its-advisory.md).

## [2026-12-24] done | The schema check: a time limit, 2020-12 and async schemas, frames in the log

An app's JSON schema is compiled and checked through one helper with a limit of 1 second each; past it the job fails as `slow-schema`, with no second call. A schema that says it is 2020-12, as `z.toJSONSchema()` of zod writes, is accepted, and an async one (`$async`) is refused as `bad-schema`. The log line of an uncaught error carries the stack's frames, never the message. In Recent calls a `slow-schema` failure reads "Wrong format". The queue and the runner are unchanged. Owner step: `node cli.ts wicket server` from vps-deploy.

## [2026-12-24] todo | A job stopped by the schema's time limit has no word of its own

A `slow-schema` failure is recorded as `wrong-format`, so Recent calls shows "Wrong format" for it.
[Todo](todos/a-job-stopped-by-the-schema-time-limit-has-no-word-of-its-own.md).

## [2026-12-24] done | Dependencies: Playwright 1.66.0

From the estate's dependency audit of 2026-12-22. `@playwright/test` 1.62.0 to 1.66.0 in `web/`, because its Chromium (151) was eight majors behind Chrome. The new one brings Chromium 160 and no longer asks for `fsevents` 2.3.2, so that entry left the lockfile. Tests only, nothing to deploy. The gate, both builds and the browser specs pass (48 passed, 44 screenshot specs skipped without `SHOTS_DIR`). `parse5` had already moved with task 39. The audit still names `domutils` 2.8.0 and 3.2.2 in `docs-site/` (GHSA-42h4-gpjh-8xhf and five more, fixed in 4.1.0): the newest `cheerio` and `renderkid` still ask for the old lines, and only the docs build reads them, over this repo's own pages.

## [2026-12-24] todo | Task 40 filed: the docs build takes `domutils` 4.1 through a small layer of our own

Six advisories name `domutils` up to 4.0.2 and no package above it takes the fix. The owner chose to replace it. A
29-line layer over the fixed 4.1.2, tried in copies of two docs builds, leaves both audits clean and every built file
the same. [Task 40](briefs/done/40-the-docs-build-takes-domutils-through-a-layer-of-our-own.md).

## [2026-12-24] done | Task 40: the docs build takes `domutils` 4.1 through a small layer of our own

`docs-site/vendor/domutils-compat/` stands in for `domutils`: the fixed 4.1.2 plus the seven names its older callers still use. Both audits of `docs-site/` go from 33 high to 0, `npm ls domutils` shows every user on the folder, and the 62 built files are byte for byte the same. The root lockfile and the image don't change. It goes when the packages above ask for 4.1 themselves. Nothing to deploy on its own. See [the brief](briefs/done/40-the-docs-build-takes-domutils-through-a-layer-of-our-own.md) and [decisions-docs-site.md](wiki/decisions-docs-site.md).

## [2026-12-24] todo | Tasks 41 to 45 filed: the open todos become briefs

The owner had the Backlog's open todos read on 2026-12-24 and asked for every item to be built, with two rules: stored
data stays as it is, and a person sees no difference without an approved drawing. Each item was checked again in the
code before it became a brief. Nothing was built.

- [Task 41](briefs/done/41-a-reason-the-page-does-not-know-shows-failed-alone.md), A reason the page doesn't know
  shows Failed alone: an open queue page keeps its records when the server knows a newer failure word.
- [Task 42](briefs/done/42-two-more-failures-are-kept-under-the-right-word.md), Two more failures are kept under the
  right word: a schema stopped at its time limit is kept as slow-schema, and a cloud body of null as bad-answer.
- [Task 43](briefs/done/43-recent-calls-names-a-schema-that-took-too-long.md), waits for its drawing, Recent calls
  names a schema that took too long: a call stopped by the schema's time limit says Slow schema in Recent calls.
- [Task 44](briefs/done/44-a-long-row-keeps-its-failure-word-on-the-line.md), waits for its drawing, A long row
  keeps its failure word on the line: Recent calls gives up some space between its columns so the failure word stays
  beside Failed.
- [Task 45](briefs/done/45-the-polling-hook-loses-a-line-that-does-nothing.md), The polling hook loses a line that
  does nothing: the queue page's polling no longer clears a timer that a hidden tab ignores anyway.

## [2026-12-24] done | Task 41: a reason the page doesn't know shows Failed alone

An open queue page keeps its list of calls when the server sends a failure word that the page doesn't know: the row says "Failed" alone. Before, one such word failed the whole answer until a reload. Only the page's own parse is lenient, and only for a word: the shared schema stays strict. It helps pages loaded from this version on. The checked model gave every recorded result and is unchanged. Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only. See [the brief](briefs/done/41-a-reason-the-page-does-not-know-shows-failed-alone.md).

## [2026-12-24] done | Task 42: two more failures are kept under the right word

A call whose schema is stopped at its time limit is kept as `slow-schema`, and a cloud body of `null` as `bad-answer`. The list has ten words. Recent calls still says "Wrong format" for the new one, until task 43's drawing. Rows kept before stay as they are, with no migration. `wiki/api.md` says when each word is used. The checked model gave every recorded result and is unchanged. Owner step: `node cli.ts wicket all` from vps-deploy; a page that was open before it needs one reload. See [the brief](briefs/done/42-two-more-failures-are-kept-under-the-right-word.md) and [decisions-server.md](wiki/decisions-server.md).

## [2026-12-25] done | Task 45: the polling hook loses a line that does nothing

`usePolling` no longer clears its timer when the tab hides, because the timer's own step asks nothing in a hidden tab. Nothing changes on the page: a minute behind another tab gave no request, and both requests came at once on return. The tests are unchanged. No test holds the `clearTimeout` at the start of `tick`, which is what keeps two chains of polls from running. Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only. See [the brief](briefs/done/45-the-polling-hook-loses-a-line-that-does-nothing.md).

## [2026-12-25] unblocked | Task 43: the owner's yes to the drawing

[Task 43](briefs/done/43-recent-calls-names-a-schema-that-took-too-long.md) is free to build. The pictures and their
README are in `design/43-recent-calls-names-a-schema-that-took-too-long/`. Moved from `blocked/` to `todo/`.

## [2026-12-25] unblocked | Task 44: the owner's yes to the drawing

[Task 44](briefs/done/44-a-long-row-keeps-its-failure-word-on-the-line.md) is free to build. The pictures and their
README are in `design/44-a-long-row-keeps-its-failure-word-on-the-line/`. Moved from `blocked/` to `todo/`.

## [2026-12-25] done | Task 43: Recent calls names a schema that took too long

A call stopped because its schema took more than a second to check says "Failed Slow schema" in Recent calls, where it said "Failed Wrong format". One label; nothing is stored or read differently, and a slow schema kept before task 42 still says "Wrong format". The built page matches the approved pictures at 1280 and at 390 px. Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only; the word is seen once task 42's server is out too. See [the brief](briefs/done/43-recent-calls-names-a-schema-that-took-too-long.md).

## [2026-12-25] done | Task 44: a long row keeps its failure word on the line

The cells of Recent calls take 12 px of side space in every card under 796 px, the measured width at which the longest row fits with 16. No card is wider than 789 px today. From 1200 px up no row is cut, and the built page matches the approved picture. In windows of 670 to 748 and 1054 to 1132 px a long row still runs out of its card, as before: the narrow list would have to start earlier there, which needs a drawing. Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only. See [the brief](briefs/done/44-a-long-row-keeps-its-failure-word-on-the-line.md).

## [2026-12-25] todo | A long row of Recent calls is still cut in two ranges of window width

What task 44 left, with the width at which the table would have to start. It needs a drawing first. See
[the todo](todos/a-long-row-is-cut-in-two-window-widths.md).

## [2026-12-25] maintenance | ward-auth 1.4.0

`server/vendor/ward/` and `web/vendor/ward/` hold ward-auth 1.4.0, byte for byte the libraries repository's copy. No code of Wicket changed. Both guards keep the one `guardedPath`, which answers 401 for an unknown API path also when the page is served at `/` ([sign-in.md](wiki/sign-in.md)). A session answer that isn't JSON, such as a proxy's own page, shows "Wicket can't be reached" with Try again. It deploys with the next change.

## [2026-12-27] todo | Tasks 46 to 47 filed: the open todos become briefs

The owner had the Backlog's open todos read on 2026-12-27 and asked for every item to be built, with two rules: stored
data stays as it is, and a person sees no difference without an approved drawing. Each item was checked again in the
code before it became a brief. Nothing was built.

- [Task 46](briefs/done/46-a-card-too-narrow-for-its-longest-row-shows-the-list.md), waits for its drawing, A card
  too narrow for its longest row shows the list instead of the table: Recent calls is a list in every card narrower
  than 699 px, so no row runs out of it.
- [Task 47](briefs/done/47-a-refresh-between-two-looks-has-its-test.md), A refresh between two looks is held by a
  test: a test holds that a refresh doesn't make the queue page ask twice as often.

## [2026-12-27] done | Task 47: a refresh between two looks is held by a test

Two tests hold the `clearTimeout` at the start of `tick` in `usePolling`: one for a refresh between two looks, one for a tab that is hidden and shown again between two looks. Without the line both fail, with extra looks at 2.1 and 4.2 seconds. The hook is unchanged and nothing differs on the page. No deploy. See [the brief](briefs/done/47-a-refresh-between-two-looks-has-its-test.md).

## [2026-12-27] unblocked | Task 46: the owner's yes to the drawing

[Task 46](briefs/done/46-a-card-too-narrow-for-its-longest-row-shows-the-list.md) is free to build. The table starts
at a card of 712 px, not at the 699 px the brief first named. The pictures, their README and the sketch are in
`design/46-a-card-too-narrow-for-its-longest-row-shows-the-list/`. Moved from `blocked/` to `todo/`.

## [2026-12-27] done | Task 46: a card too narrow for its longest row shows the list

Recent calls is a table only in a card of 712 px or more, where it was 620. In windows of 670 to 761 and of 1054 to 1145 px it is now the list that narrower cards already show, so the word after Failed is no longer cut. At 1280 and 390 px the page is the same picture. A browser test holds the widths. A longer app or model name can still be too wide for the table; the brief has the numbers. Owner step: `node cli.ts wicket deploy` from vps-deploy, the web build only. See [the brief](briefs/done/46-a-card-too-narrow-for-its-longest-row-shows-the-list.md).

## [2026-12-31] maintenance | mise.toml beside .nvmrc

`mise.toml` names Node 26.15.0 beside `.nvmrc`, because mise doesn't read that file by itself. `mise install` and
`nvm install` now give the same Node, and a change of the version changes both files.

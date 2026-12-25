---
summary: Why Wicket's server is laid out as it is since 2026-11-11 (brief 13). The skills library's code structure (server.ts listens, app.ts builds, config.ts the one reader of the environment, fastify-plugin plugins, features used through their index, zod route schemas with a response schema per status), and what it rejected (autoload, TypeBox, decorators as dependencies or test seams, an ApiError class); the long-poll rule for connectionTimeout (35 s over a 25 s wait) and the other timeouts; the token guard kept a root hook, and no route declaring a 401. Read before moving a route, adding a feature or changing a timeout. Also: Wicket enforces the answer's format (plain, json or a JSON schema; one retry inside the job, then format_mismatch), built 2026-11-24. And: a failed call keeps one word of a closed list, in a column with no CHECK (2026-12-24).
updated: 2026-12-24
---

# Decisions: the server's layout

The server-structure entries, split from [decisions.md](decisions.md), which
was at its length limit. The same rules hold: each entry is hard to reverse,
surprising without context, and a real trade-off, and changing one needs an
explicit revisit and a `log.md` entry. The layout itself is described in
[architecture.md](architecture.md) ("The server's layout").

## The server in the house code structure
_2026-11-09_, the owner's call (one researched code structure, enforced in
every repo), with the technical calls of the 2026-11-10 grilling; built
2026-11-11. The server follows the skills library's code-structure skill:
`server.ts` is the only file that listens; `app.ts` builds the app from the
parsed `Config` and registers by name, in a fixed order; `config.ts` is the
only reader of `process.env`; the error handler, the two guards and the page
are plugins wrapped in `fastify-plugin`; the routes live in
`features/<name>/`, each used through its `index.ts` and naming what it takes
from the `FeatureContext` in its own options type; every route declares its
zod schemas from `shared/` through `@fastify/type-provider-zod`, with a
response schema for each status its handler sends. `check-structure` (strict)
and dependency-cruiser hold it. Rejected:

- `@fastify/autoload`, which hides the registration order in the file
  system; a feature registered by name is found with grep and keeps its
  option types.
- TypeBox, a second schema library: the contract is zod in `shared/`, and
  the page parses replies with the same schemas.
- Decorators for the queue, the records and the accounts: global, and typed
  only by a `declare module`. Tests pass their own handles to `buildApp`
  instead. The request's `wicketApp` stays, because it is request-scoped.
- An `ApiError` class with a code-to-status table: the handlers answer with
  `fail(reply, status, { code, message })`, and one code, `internal`, goes
  out as a 500 and as the 503 of a restart, which such a table can't say.

## A socket may stay silent longer than the longest long poll
_2026-11-10_, measured; built 2026-11-11. `connectionTimeout` is the
socket's idle timeout: with it at 2 s, a 4 s response was cut
(`ECONNRESET`), while `requestTimeout` and `keepAliveTimeout` at 2 s were
not. `GET /v1/jobs/:id?wait=N` holds a silent response for up to 25 s
(`MAX_WAIT_SECONDS`), so `connectionTimeout` is **35 s**, the longest wait
plus 10 s, and a test in `config.test.ts` keeps it above the wait. A real
socket answered `?wait=25` with 200 after 25.0 s on 2026-11-11. Beside it:
`requestTimeout` 30 s (receiving a request; bodies are at most 1 MiB),
`keepAliveTimeout` 125 s (above Caddy's two-minute idle keep-alive to its
upstream), `close-with-grace` with a 5 s delay (under compose's default 10 s
stop period), and `trustProxy` as loopback plus `AUTH_TRUSTED_PROXIES` (only
the request log's address changes: Wicket reads no `request.ip`). The queue
is cancelled in a `preClose` hook, before Fastify waits for the requests in
flight: in `onClose`, a held long poll kept the close waiting, and SIGTERM
ended at the 5 s delay with exit 1 and no records (measured 2026-11-11). A
test holds it. Rejected:
the 10 s other servers use, which would cut every long poll past 10 s; and
Fastify's default of no limit.

## The token guard stays a root hook, and no route declares a 401
_2026-11-10_, the brief's defaults and a measurement; built 2026-11-11. The
token check is an `onRequest` hook on the path `/v1/jobs`, registered at the
root by the app-tokens plugin, as before. Rejected: a hook inside the jobs
feature, which would answer a method no route has under `/v1/jobs` (a
`PATCH`) with 404 instead of 401, because the root's not-found handler never
runs a feature's hooks. No route declares a 401 response schema either: the
session guard answers `{ error: "unauthorized" }` from a hook, and the auth
plugin rewrites it into `{ code, message }` after serialisation, so a
declared 401 would refuse the guard's body and turn the reply into a 500
(measured on 2026-11-10). A test calls every signed-out `/v1` route.

## Wicket enforces the answer's format

**2026-11-24.** A request's `format` is `"plain"` (the default), `"json"`, or a JSON schema, and Wicket guarantees the
answer: for JSON it instructs the model, checks the answer, retries once inside the job, and fails the job as
`format_mismatch` if it is still wrong. Rejected: leaving each caller to check (the state until then, and the first
answer in the owner's grill that night), because every caller would repeat the same parse and retry and drift apart.
The cost is a second cloud call when the first answer is wrong. Ollama Cloud documents no structured outputs, so the
check can't rely on `format` reaching the model ([brief 21](../briefs/done/21-wicket-enforces-the-answers-format.md)).
Built 2026-11-24 as decided, with three calls the brief left open: a schema ajv can't compile fails the job at once
(`bad-schema`), before any cloud call, rather than a 400 at submit, which would put ajv in the request path; the
record counts the job's cloud calls (a `calls` column, the third migration), so a retry shows in the records; and a
schema error's path shows a key the schema doesn't name as `*`, because that key is the model's text.

## A failed call keeps one word of a closed list

**2026-12-24.** A failed record carries a `reason`: `quota`, `time-limit`, `unreachable`, `cloud-error`, `bad-answer`,
`wrong-format`, `bad-schema`, `slow-schema`, `no-key` or `unexpected` ([api.md](api.md) says when each). The list lives in
[shared/src/api.ts](../../shared/src/api.ts), and the runner's `RunFailure` carries the word to the record. "Records hold
counts and timings, never text" ([decisions.md](decisions.md)) still holds: a word of a fixed list is a name, like the
outcome. Rejected: keeping the cloud's error text, which says more but can quote a prompt.

The column (`reason TEXT`, the fifth migration) has **no `CHECK`**. The list will grow, and SQLite can't change a `CHECK`
without rebuilding the table. What guards it instead: the type on the way in, and on the way out a word the list
doesn't know reads as none, so an older build never stops at a newer row. The migration skips a column that is there
already, so a database set back to schema 4 for the server before can come forward again
([brief 38](../briefs/done/38-a-failed-call-says-why-in-one-word.md)).

`slow-schema` came later the same day, with no migration, and a `null` body moved from `unexpected` to `bad-answer`.
Rows kept before stay as they are: nothing in them says which of the two they were. The page says "Slow schema" for
the new word since 2026-12-25, and a page that doesn't know a word says "Failed" alone
([brief 42](../briefs/done/42-two-more-failures-are-kept-under-the-right-word.md),
[brief 43](../briefs/done/43-recent-calls-names-a-schema-that-took-too-long.md)).

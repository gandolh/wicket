---
summary: The API contract callers build against (just-a-bot quotes it), settled 2026-11-04. WICKET_URL and WICKET_TOKEN; POST /v1/jobs, GET /v1/jobs/:id with ?wait long-polling, DELETE /v1/jobs/:id; the admin routes for the page (GET /v1/queue, force close, clear queue); what ticket, nowServing and position mean; the statuses; format plain, json or a JSON schema, which Wicket checks, asking once more, since 2026-11-24 (format_mismatch); result { text, model } (backup dropped 2026-11-04, cloud only); a cloud failure fails the job; errors (400, 401, 404, 503 queue_full); how long an answer is kept; health and metrics; since 2026-12-24 the word a failed record keeps (`reason`). Read before writing a caller or changing a route.
updated: 2026-12-24
---

# API

The contract below, down to "401 for a missing or unknown token", is the text
other repos' briefs quote. Keep it word for word. Anything after it adds detail
a caller can rely on without changing the contract. Its one change since
2026-11-04: `format` took `"plain"` on 2026-11-24, and Wicket checks a JSON
answer since then.

## The contract

Callers set `WICKET_URL` (the API base) and `WICKET_TOKEN` (a per-app bearer
token that names the app).

- `POST {WICKET_URL}/v1/jobs` with `{ messages: [{role, content}], format?: "plain" | "json" | <JSON schema> }` → `202 { id, ticket, nowServing, position, status }`.
- `GET {WICKET_URL}/v1/jobs/:id` (optional `?wait=25` long-polls up to 25 s for a change) → `{ id, ticket, nowServing, position, status: "queued"|"running"|"done"|"failed"|"cancelled", result?: { text, model }, error? }`.
- `DELETE {WICKET_URL}/v1/jobs/:id` cancels the caller's own job.
- Admin, UI session only: `GET /v1/queue`, `POST /v1/queue/running/cancel` (force close), `POST /v1/queue/clear`.
- 401 for a missing or unknown token.

## What the fields mean

- **`WICKET_URL`**: the API base, with no trailing slash. In production that
  is `https://<your domain>/wicket-api`. A caller in a container on the same
  box uses that public address too: under the box's rootless Docker a
  container can't reach the host's loopback.
- **`WICKET_TOKEN`**: sent as `Authorization: Bearer <token>`. Wicket knows
  which app each token belongs to; the app name lands in the records.
- **`messages`**: Ollama's chat messages. `role` is `system`, `user` or
  `assistant`; `content` is a string. At least one message. The body is at
  most 1 MB.
- **`format`**: the shape of the answer, which Wicket guarantees (2026-11-24).
  - `"plain"`, or left out: free text, the answer as the model wrote it.
    Nothing is added or checked, and no `format` goes to Ollama.
  - `"json"`: a JSON object or array.
  - A JSON schema (an object): JSON that matches it. It is read as ajv 8
    reads it by default (draft-07, unknown keywords ignored). A schema whose
    `$schema` is the 2020-12 address, as zod's `z.toJSONSchema()` writes, is
    accepted and read by that draft's rules. A schema ajv can't compile, or
    an async one (`$async`), fails the job at once, before any call.
    Compiling the schema and each check of an answer may take 1 second at
    most; past that the job ends `failed` and the model isn't asked again.

  For `"json"` and a schema, Wicket adds one system message at the end of the
  conversation asking for JSON only (with the schema, when there is one), and
  still passes `format` to Ollama as it is. It reads the answer with one
  surrounding Markdown code fence dropped. When the answer isn't the asked
  shape, Wicket asks once more in the same job: the conversation, the model's
  answer, and a short message saying what was wrong (not JSON, or the first
  three schema errors). That second call takes the same queue slot and the
  same time limit as the first. Still wrong, the job ends `failed`. Any other
  string is a 400. Whether Ollama Cloud honours `format` on its own is
  unchecked until the owner's live check ([providers.md](providers.md)).
- **`id`**: an opaque string, unique, unguessable. Use it in the URLs.
- **`ticket`**: the call's number in the queue, counting up. Never reused,
  even across restarts.
- **`nowServing`**: the ticket running now, or, when nothing runs, the last
  ticket that ran. 0 before the first call.
- **`position`**: the call's place in the waiting line: 1 means it runs next.
  0 once it runs or has finished.
- **`status`**: `queued` (waiting), `running`, then one of `done`, `failed`
  or `cancelled`.
- **`result`**: on `done` only. `text` is the answer, `model` is the Ollama
  Cloud model that answered. For `"json"` or a schema, `text` is the checked
  JSON re-serialised (`JSON.stringify` of the parsed answer), so
  `JSON.parse(text)` always works; the model's own spacing is gone. (Until
  2026-11-04 `result` also had `backup`; Wicket asks the cloud only since
  then.)
- **`error`**: on `failed` only, a short message that never repeats the
  prompt or the answer, such as "the cloud model answered 429: you have
  reached your usage limit", "the cloud model took longer than 120 s" or "the
  cloud model answered with reasoning and no answer". A format still wrong
  after the retry (`format_mismatch` in Wicket's log) reads "the model's
  answer was not valid JSON after one retry", "the model's answer was not a
  JSON object or array after one retry", or "the model's answer did not match
  the schema after one retry: /rooms (type)", the first schema error's path
  and keyword (a key the schema doesn't name shows as `*`); a schema that
  can't be compiled or is async, "the format is not a JSON schema Wicket can
  check"; a compile or a check past its second (`slow-schema` in the log),
  "checking the answer against the schema took too long". On
  `cancelled`, a short reason: cancelled by the caller, force closed,
  cleared, or the server restarted.

## Behaviour a caller can rely on

- **The request body is strict.** An unknown field (a `model`, a `stream`) is
  a 400. Callers never choose a model.
- **Long-polling.** `?wait=N` holds the answer up to N seconds (at most 25)
  and returns as soon as the status, the position or `nowServing` changes.
  A finished job returns at once. Without `wait`, it answers at once.
- **Cancel.** `DELETE` answers 200 with the job as it is after the call. A
  waiting or running job becomes `cancelled`; a running one has its request
  to Ollama aborted. A finished job is left as it was.
- **A cloud failure fails the job.** When Ollama Cloud errors, times out or
  refuses (a spent quota is a 429), the job ends `failed` with the reason and
  the next ticket runs. There is no second model. Retry later with a new
  `Idempotency-Key` (the old one still answers with the failed job), or tell
  your user.
- **A wrong format fails the job, after one retry.** A `"json"` or schema job
  whose answer is still the wrong shape after Wicket asked once more ends
  `failed` (`format_mismatch`). The retry costs a second cloud call; Wicket
  never asks a third time. A caller may keep its own checks on top.
- **A call sent again gets its first ticket** (2026-12-22). `POST /v1/jobs`
  takes an optional header, `Idempotency-Key`: 1 to 100 characters that the
  app makes up for each call, such as a UUID (400 when empty or longer). When
  no answer to a POST comes, post once more with the same key: a call Wicket
  already has answers 202 with its job as it is now (waiting, running or
  over, a cancelled one too), even when the line is full, and no new ticket is
  made. The two bodies aren't compared, so never reuse a key for another call.
  A key belongs to the app of the token, lives as long as its job (10 minutes
  after the end, never past a restart) and stays in memory. Without the
  header every POST is a new call.
- **Answers are kept in memory for 10 minutes** after a job finishes, then the
  job is forgotten and `GET` answers 404. Nothing about the answer is
  written to disk.
- **A restart forgets every job.** `GET` on a job from before the restart is a
  404: treat it as cancelled and submit again.
- **Another app's job** is a 404, the same as a job that doesn't exist.
- **Errors** have the shape `{ code, message }`:
  - 400 `invalid_request`: the body or a parameter is wrong;
  - 401 `unauthorized`: a missing or unknown token (or, on the admin routes,
    no session);
  - 404 `not_found`: no such job for this app;
  - 503 `queue_full`: 200 calls are already waiting; try again later.

## For the page and the box

- `GET /v1/queue`: the server's clock (`serverTime`), now serving, the
  running call (id, app, ticket, model, when it started) and
  the waiting tickets (id, app, ticket, when each joined). Times are epoch
  milliseconds. No message text.
- `POST /v1/queue/running/cancel`: force close the ticket the body names, a
  strict JSON `{ id }` (400 without it). 200 with `{ closed: true }`, or
  `{ closed: false }` when that ticket doesn't run.
- `POST /v1/queue/clear`: 200 with `{ cleared: <how many> }`.
- `GET /v1/records?limit=N` (default 50, at most 200): an addition for the
  page, session only: the newest records, and per app for the last 24 hours
  and 7 days the total, `ok`, `failed` and `cancelled`.
  A record's `reason` (2026-12-24) is `null`, or for a failed call one word:
  `quota` (the cloud answered 429), `time-limit`, `unreachable`,
  `cloud-error` (any other status outside 200 to 299), `bad-answer` (not JSON,
  an error in the body, reasoning only, or empty, a body of `null` too),
  `wrong-format` (after the second try), `bad-schema`, `slow-schema` (a compile
  or a check stopped at its time limit), `no-key`, or `unexpected`. A failure
  kept before that day has `null`, and one kept before `slow-schema` was on the
  list has `wrong-format`. A job's own `error` doesn't carry the word.
- The two admin POSTs refuse a browser that says it came from another site
  (403 `cross_site`), before the body is read as valid or not.
- `GET /v1/health`: open, `{ ok: true }`, for the deploy's check.
- `GET /metrics`: Prometheus text, refused (404) on a request that came
  through a proxy. The box's Prometheus scrapes `127.0.0.1:8808/metrics`.
- Sign-in routes sit under `/auth`, from the vendored ward-auth.

The browser reaches all of these under `/wicket-api`; Caddy strips the prefix,
and so does the server when reached directly.

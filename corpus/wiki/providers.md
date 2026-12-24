---
summary: How a job reaches the model, as built 2026-11-04 and made cloud only the same day (brief 08). Ollama Cloud only, no model on the box; the settings and their defaults (gpt-oss:120b, 120 s); what counts as a failure (no key, unreachable, a timeout, anything but 2xx, a bad body, reasoning and no answer) and that it fails the job with the reason; how a cancel is told from a timeout; what the caller's error and the log say (never the prompt); running with no key; how it was tested (stub servers); the format check and its retry (2026-11-24); the opt-in live check of format against the cloud, result pending.
updated: 2026-12-24
---

# Providers

[`server/src/features/queue/runner.ts`](../../server/src/features/queue/runner.ts) builds the queue's
runner. Why Wicket asks Ollama Cloud only is in [decisions.md](decisions.md)
("Ollama Cloud only"); this page is how it works. The page keeps its name from
when there were two providers, a cloud and a backup; the backup was dropped on
2026-11-04.

## One call

The runner sends Ollama's `POST /api/chat` with `model`, `messages`,
`stream: false`, the caller's `format` when it is `"json"` or a schema (never
`"plain"`), and `Authorization: Bearer <OLLAMA_API_KEY>`. The answer is
`message.content`, trimmed, and the job's result is `{ text, model }`.

Since 2026-11-24 a `"json"` or schema job goes through
[`format.ts`](../../server/src/features/queue/format.ts): a system message
asking for JSON only, the check (ajv 8 for a schema), and at most one more
call with the answer and what was wrong; [api.md](api.md) has what callers
see. Both calls share the job's one time limit, and each is reported through
`attempt`, so the record's `calls` is 2 after a retry.

Whether Ollama Cloud itself honours `format` is unchecked: its cloud page says
cloud models don't support structured outputs. Since 2026-11-24
[`live-format.ts`](../../server/src/live-format.ts) checks it with one live
call, opt-in by `WICKET_LIVE_FORMAT=1`, run by the owner where the key is
(`docs/owner-setup.md` section 11): it asks for prose with a schema in
`format` and prints honoured, ignored or refused. Result: pending the owner's
run. Wicket's own check holds the format whatever the cloud does; this only
says whether passing `format` on helps.

## Settings

| Variable | Default | |
|---|---|---|
| `OLLAMA_API_KEY` | unset | Secret. Unset, every job fails at once, saying so. |
| `WICKET_CLOUD_URL` | `https://ollama.com` | |
| `WICKET_CLOUD_MODEL` | `gpt-oss:120b` | just-a-bot's default. |
| `WICKET_CLOUD_TIMEOUT_SECONDS` | 120 | |
| `WICKET_CLOUD_THINK` | unset | `low`, `medium` or `high`. Unset sends no `think` field. |

[`config.ts`](../../server/src/config.ts) checks them at start and names any
that is wrong, never repeating the key. Old `WICKET_BACKUP_*` lines in an
`.env` are ignored.

## The reasoning level

`WICKET_CLOUD_THINK` sets Ollama's `think` field for every call; there is no level per app and no caller
field. Unset, the request body is exactly the one above. Any other value than `low`, `medium` or `high` stops
start-up with a message naming the variable.

Ollama's thinking docs (read 2026-11-23): gpt-oss takes `think` as `low`, `medium` or `high`, uses `medium` when
the field is left out, and can't turn reasoning off; a model that can't take levels takes `false` as its lowest.
The reasoning comes back in `message.thinking` and the answer in `message.content`. The answer is the content
alone: the thinking text never reaches the result, the log or a caller's error, and a test keeps it so. The runner
only checks whether `thinking` is blank, to tell a reply that only reasoned from a blank one (2026-11-24, below).

Wicket doesn't ask the model what it takes. A model that refuses the field fails each job with Ollama's own
reason, shown on the queue page. Unset or recheck the level whenever `WICKET_CLOUD_MODEL` changes.

Whether Ollama Cloud takes the field for gpt-oss is unchecked live; the owner's before-and-after comparison
(brief 16's owner steps, in [owner-setup.md](../../docs/owner-setup.md)) settles it and picks the level.

## What counts as a failure

No key is set; the cloud can't be reached; it takes longer than its timeout;
it answers anything but 2xx (a bad key is a 401, a spent quota a 429); it
sends a body that isn't JSON, `error` in a 200, an empty answer, or reasoning
and no answer. Each ends the job `failed` with the reason, and the queue starts
the next ticket. There is no second model to ask.

A blank `content` with a non-blank `thinking` is its own failure (2026-11-24):
the model spent its turn reasoning and wrote no answer. The caller's error is
the fixed "the cloud model answered with reasoning and no answer"; a blank
`content` with no reasoning stays "sent an empty answer". The reasoning never
stands in for the answer.

## A cancel is not a failure

Each call listens to two signals: the job's (aborted by the queue on a
caller's `DELETE`, a force close, a clear or shutdown) and its own timeout,
joined with `AbortSignal.any`. When the call ends early, the runner checks the
job's signal first: if it fired, the job was cancelled and the abort goes back
to the queue, which has already marked it `cancelled`. Only a timeout on its
own is a failure. Aborting the request is what stops Ollama generating: it
stops when the connection closes. The tests watch the stub server see the
connection close.

## What the caller and the log see

- A caller's `error` on a failed job says what the cloud did, like "the cloud
  model answered 429: you have reached your usage limit", "the cloud model
  took longer than 120 s", or "the cloud model can't be asked:
  OLLAMA_API_KEY is not set". Ollama's own error text is cut to 120
  characters.
- The log gets one line per failure, with a status code or a kind and never
  Ollama's text, which could in principle quote the prompt. The kinds the
  runner names: `timeout`, `unreachable`, `bad-body`, `error-body`, `empty`,
  `thinking-only` (as "the cloud failed (<kind>)"), and `format_mismatch`,
  `bad-schema` and `slow-schema` (as "a job failed (<kind>)": the format
  failed). `slow-schema` is a compile or a check of the caller's schema
  stopped after 1 second.

## How it was tested (2026-11-04)

Against a stub Ollama server on loopback: the cloud answering, with `format`
as `"json"` and as a schema; failing on a 500, 429, 401, a non-JSON body, an
empty answer, an error in a 200, a timeout and an unreachable cloud; failing at
once with no key; a failure in the queue followed by the next ticket running;
and force close or the caller's cancel aborting the request. The image was
run with no key and a job ended `failed` with the no-key reason. No real model
was asked.

# Task 35: a call that is sent again gets its first ticket

**Depends on:** none. [Task 34](34-force-close-ends-the-ticket-it-names.md) goes first: it costs more.

**Builder:** Sonnet: one optional header and one lookup.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by [task 33](33-a-checked-model-of-the-queue.md), which checked the queue in every order of its
steps and replayed what broke.

## Context

An app posts a call. Wicket gives it a ticket, and the answer to the POST gets lost: the network drops, or the app's own
time limit passes. The app has no id, so it can't ask for the ticket or cancel it. When it posts the call again, it gets
a second ticket. The model works for both, and nobody reads the first answer.

**What it costs:** one call to the model for nothing, up to 120 seconds, while everybody behind it waits. It is rare: a
POST answers at once, and just-a-bot gives it 15 seconds. just-a-bot doesn't post again by itself today. It tells the
person that Wicket didn't answer, and the person asks again.

The path is `Queue.today-lost-answer.cfg` in the [verify-queue skill](../../../.claude/skills/verify-queue/SKILL.md).
The fix below holds in the model with every other rule (`Queue.fixed-lost-answer.cfg`), and it turned the replay green
on a copy of the code.

## Decisions

All settled. None is open.

- **`POST /v1/jobs` takes an optional header, `Idempotency-Key`:** 1 to 100 characters that the app makes up for each
  call, such as a UUID. A longer or empty one is a 400. The body stays strict and unchanged.
- **A key the app has used gives back its first ticket,** 202 with the job as it is now: waiting, running or over. Wicket
  makes no new ticket and doesn't compare the two bodies.
- **A key belongs to its app.** Another app's equal key is another call.
- **A key lives as long as its job:** 10 minutes after the end, and never past a restart. It stays in memory: no record,
  no log line.
- **Without the header nothing changes.**
- **A key is looked up before the full-line check,** so a call that is already in a full line gets its ticket.
- **Not covered:** an app that never posts again. Its ticket takes its one turn. Rejected: dropping a ticket that nobody
  has asked about for a while, because the contract lets an app come back later.

## Files you OWN

- `server/src/features/queue/queue.ts` (`submit`), `server/src/features/jobs/routes.ts`, `shared/src/api.ts` (the
  header's schema), and their tests
- `server/src/features/queue/queue.replay.test.ts`: only `.fails`
- `.claude/skills/verify-queue/`, `docs/user-flows.md` (one sentence), `corpus/`

## Files you must NOT touch

- The block "The contract" in `corpus/wiki/api.md`, which other repos quote word for word. The header goes under "Behaviour
  a caller can rely on".

## What to do

1. Read the header in the route and hand the key to `submit`. Keep it on the job.
2. Tests: the same key twice gives one ticket; two apps with one key give two; a key after a restart gives a new ticket;
   an empty key is a 400; a key works while the line is full.
3. Follow "When a finding is fixed" in the skill for `Queue.today-lost-answer.cfg`.
4. Write the header into `corpus/wiki/api.md`, with what a caller does: post once more with the same key when no answer
   comes.

## Acceptance

- "reaches the model once" in `queue.replay.test.ts` loses its `.fails` and passes.
- `npm run check` exits 0, and `check-models.mjs run` gives the recorded result for every config.

## Owner steps

- After: `node cli.ts wicket server` from vps-deploy.
- After: a brief in just-a-bot, so that its client sends the header and posts once more when no answer comes. Until then
  nobody gains from this task.

## Outcome (2026-12-22)

Built as written; the commit's subject ends in `(brief 35)`. The route reads `Idempotency-Key` through a loose header schema, and `Queue.submit` returns the app's job with that key before the full-line check. The replay passes without `.fails`; queue and route tests cover the cases. The model's `today` configs hold the fixed value, and `Queue.repeats-get-a-new-ticket.cfg` keeps the old one. No caller sends the header yet.

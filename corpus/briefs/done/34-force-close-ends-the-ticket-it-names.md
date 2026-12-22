# Task 34: Force close ends the ticket it names

**Depends on:** none.

**Builder:** Sonnet: one id through a request, a route and a method.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by [task 33](33-a-checked-model-of-the-queue.md), which checked the queue in every order of its
steps and replayed what broke.

## Context

You press "Force close" on ticket 12, and the dialog asks "Force close ticket 12?". Ticket 12 ends by itself, ticket 13
starts, and you confirm. The request says "close what runs", so Wicket closes ticket 13. The page says "Force closed
ticket 12."

The page looks at the queue every 2 seconds and takes the dialog away when another ticket runs. So the gap is those 2
seconds and the time your request needs. A stuck call that ends by its 120-second limit while you confirm falls into it.

**What it costs:** a call that wasn't stuck is thrown away, its app is told "force closed from the queue page", and the
page names the wrong ticket.

The path is `Queue.today-force-close.cfg` in the [verify-queue skill](../../../.claude/skills/verify-queue/SKILL.md).
The fix below holds in the model with every other rule (`Queue.fixed-force-close.cfg`), and it turned the replay green
on a copy of the code.

## Decisions

All settled. None is open.

- **The request names the ticket by its `id`,** in a strict JSON body, `{ id }`. Without one it is a 400. The page is the
  only caller, and it is deployed with the server.
- **`Queue.forceClose(id)` closes only that ticket,** and answers false when another one runs or none.
- **The answer keeps its shape,** `{ closed }`.
- **When nothing was closed, the page says** "Ticket 12 was already over." It replaces "Nothing was running by then.",
  which isn't always true any more.

## Files you OWN

- `server/src/features/queue/queue.ts` (`forceClose`), `server/src/features/queue/routes.ts`
- `shared/src/api.ts` (the body's schema), `web/src/api.ts` (`forceClose`), `web/src/QueuePage.tsx` (the call and the
  message), `web/e2e/` where it covers the message
- The tests that call it: `queue.test.ts`, `runner.test.ts`, `admin.test.ts`, `app.test.ts`, `auth.test.ts`
- `server/src/features/queue/queue.replay.test.ts`: `.fails`, and the id in the last replay's `forceClose()`
- `.claude/skills/verify-queue/`, `docs/user-flows.md` (the red state), `corpus/`

## Files you must NOT touch

- `Clear queue`: it drops whoever waits, and its dialog says so

## What to do

1. Give the route, the method and the page's request the id. Declare the 400 in the route's response schemas.
2. Give the tests that call `forceClose()` the id. Add one: the id of a ticket that waits closes nothing.
3. Change the message on the page.
4. Follow "When a finding is fixed" in the skill for `Queue.today-force-close.cfg`.
5. Correct the admin route in `corpus/wiki/api.md`, and the chart in `docs/user-flows.md`.

## Acceptance

- "leaves the next ticket, which the dialog didn't name, running" in `queue.replay.test.ts` loses its `.fails` and passes.
- `npm run check` exits 0, and `check-models.mjs run` gives the recorded result for every config.

## Owner steps

- After: `node cli.ts wicket all` from vps-deploy.

## Outcome (2026-12-22)

Built as written; the commit's subject ends in `(brief 34)`. The route takes a strict `{ id }`, `Queue.forceClose(id)` closes only that job, and the page says "Ticket 12 was already over." when nothing was closed. The replay passes without `.fails`, a queue test covers the id of a waiting job, and a route test covers the 400s. The model's `today` configs hold the fixed value, and `Queue.closes-whatever-runs.cfg` keeps the old one. A page left open across the deploy gets the 400 and shows "That didn’t work" until a reload.

# Task 33: a checked model of the queue, and charts of the main flows

**Depends on:** my-personal-skills task 79 (house-style 1.11.0 and plugin 0.98.0).

**Builder:** Opus: it reads code where the order of steps matters, writes a model of it and judges what a broken rule
costs.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by my-personal-skills after reading this repo's code (its wiki page `state-machines-2026-12-22.md`).
Nothing was run here.

## Context

Every app's calls to the language model go through one queue: one runs, the rest wait with a ticket number, and each
app asks until its answer is there. The queue lives in memory and a restart cancels what waits, which is a settled
decision. An app that waits for an answer nobody will give it is what must not happen.

The tests run this code in one order. A model runs it in every order: `create-formal-verification-skill` describes the
steps in TLA+, a small language for this, and its checker, TLC, tries each order and prints the shortest path that
breaks a rule. `statechart` draws a user flow as a checked Mermaid chart. Both come with the personal-skills plugin.
The rules for using them are one page, the house-style skill's `references/state-machines.md`. Read it first.

## Decisions

All settled. None is open.

- **One skill per subsystem:** `verify-queue`, in `.claude/skills/`.
- **"Suspected" means read, not run.** It is a bug once TLC finds the path and a test replays it on the real code. One
  that doesn't happen is written down too, with the reason.
- **A rule that holds is a result.** The model stays, with a second config that breaks the rule, so that a later
  change to the code is checked against it.
- **No product code changes.** Each bug gets its own brief with the path, the harm and a fix the model has already
  passed. Its replay is a test that is expected to fail, so `npm run check` stays green until the fix is in.
- **TLC stays out of `npm run check`,** because it needs Java. `check-models.mjs` goes in: it fails when code changes
  under a model.

## `verify-queue`: the queue

**What can happen at the same time.** Force close while a call is running. A call that ends in the same moment. Clear
queue while an app submits. An app that stops asking, or whose request gets no answer. A restart.

**The rules it must keep**

1. The model gets one call at a time.
2. Every ticket ends as done, failed or cancelled, and its app can read which.
3. Tickets run in the order they were taken.
4. Force close ends the running call and no other.
5. After a restart an app that asks for its old ticket is told that it is gone.

**Read first**

- `server/src/features/queue/queue.ts`: `submit`, `pump`, `execute`, `end`, `settle`, `cancel`, `forceClose`, `clear`,
  `close`, `waitForChange`
- `server/src/features/queue/runner.ts`: what an abort does to the request that is under way
- `server/src/features/jobs/routes.ts`: what an app gets for a ticket the queue no longer has

**Suspected**

1. Force close aborts the call and starts the next one in the same step. Until the aborted request has really stopped,
   the provider can have two.
2. A submit carries no id from the app. When its answer is lost, the app submits again, and the first ticket still
   takes its turn for an answer nobody reads.

Every change of the queue happens in one step without an `await`, so rules 2 to 4 probably hold.

**Where a replay gets in.** `server/src/features/queue/queue.test.ts` uses `server/src/testing/stub-runner.ts`, which
holds a call until the test lets it go. For the first suspicion the stand-in must take its time to stop after an
abort.

## The user flows

`docs/user-flows.md`, one chart for each, 20 arrows or fewer, in the words on the screen. Under each chart: what it
leaves out, and the commit it was read from.

| Flow | Chart these too |
|---|---|
| An app submits a call, waits and gets its answer | A full queue, a failed call, a restart |
| Force close a stuck call | What its app is told, what runs next |
| Clear the queue | The question before it, what the apps are told |

## Files you OWN

- `.claude/skills/verify-queue/`
- The replay: `server/src/features/queue/queue.replay.test.ts`
- `docs/user-flows.md`, and its row in `docs/README.md`
- `vendor/house-style/` (the sync writes it) and `check:conventions` in `package.json`
- `corpus/`

## Files you must NOT touch

- Product code, and the tests that are there already
- The text of a prompt or an answer: none is written to a file, a log, a test or the wiki
- The real provider: no model or test calls it

## What to do

1. `npm run house-style:sync -- house-style-v1.11.0`, then `npm run check:conventions`. A new finding sits on a line
   with an apostrophe in its text and was always there: fix it in a commit of its own, the one change to product code
   this brief allows. If the tag doesn't exist, stop and tell the owner.
2. Read the files above, then write the skill by `create-formal-verification-skill`. Each step of the model has the
   name of its function. `<Model>.today.cfg` is the code as it is.
3. Write `model.json`: the files the model covers, and for each config `holds` or the rule it breaks. For a rule that
   holds today, add a config that breaks it. `node vendor/house-style/bin/check-models.mjs run` tells whether TLC
   agrees.
4. Replay each path on the real code, in the file named above.
5. For each bug: put the fix in the model, run it again, and file a brief in `corpus/briefs/todo/`.
6. `node vendor/house-style/bin/check-models.mjs sync <skill>`, then add
   `&& node vendor/house-style/bin/check-models.mjs` to the end of `check:conventions`.
7. Draw the flows by the `statechart` skill's `SKILL.md`.
8. In the wiki: a line in `status.md`, and in the page that describes this code what the model says about it.

## Acceptance

- `npm run check` passes.
- `node vendor/house-style/bin/check-models.mjs run` gives the recorded result for every config, and at least one
  config breaks a rule.
- Every suspicion above has an answer: a replay and a brief, or the reason it can't happen.
- With one line changed in a covered file, `check-models.mjs` fails. Undo the line.
- `git diff` shows no change to product code outside step 1.
- Every chart in `docs/user-flows.md` shows on GitHub.

## Owner steps

- Before: merge my-personal-skills' branch, push the tag `house-style-v1.11.0`, update the plugin to 0.98.0.
- Before: Java 11 or later on the machine that builds this (`java -version`). TLC downloads itself.
- After: read what broke, if anything did, and say which fix goes first.

## Outcome (2026-12-22)

Built in the commits ending in "(brief 33)". No product code changed.

- **The model:** the [verify-queue skill](../../../.claude/skills/verify-queue/SKILL.md), 16 configs. One request open at
  a time, tickets in order, each ticket ends once, an app that keeps asking is told, and an old ticket is gone after a
  restart: all hold. Rule 4 breaks.
- **Suspicion 1 can't happen with today's runner.** The next call starts in the same step, but `fetch` closes the
  connection inside `abort()`, before `forceClose()` returns. In 30 of 30 runs against a server on the same machine the
  model's side never had two open. What Ollama Cloud does after a connection closes was not looked at. A runner that is
  slow to stop would break the rule (`Queue.slow-to-stop.cfg`), and two replays with the real runner watch for it.
- **Suspicion 2 happens:** [task 35](../todo/35-a-call-sent-again-gets-its-first-ticket.md).
- **Two that nobody suspected:** Force close can end the ticket after the one its dialog named ([task
  34](../todo/34-force-close-ends-the-ticket-it-names.md)), and after a kill the ticket numbers are given out again
  ([task 36](../todo/36-a-ticket-number-survives-a-kill.md)).
- **Each fix** holds in the model alone and with the other two, and turned its replay green on a copy of the code.
- **The skill was tried on two scratch breaks** in that copy: a request that ignores its abort, and a `clear()` that ends
  nothing. It caught both. With one line changed in `runner.ts`, `check-models.mjs` failed.
- **The flows:** [user-flows.md](../../../docs/user-flows.md), three charts with 14 to 16 arrows. They were drawn with
  Mermaid 13.0.0 in a browser. Nobody has looked at them on GitHub, because the commit isn't pushed.
- **House-style is 1.11.1,** the newest tag. It gave no new finding, so step 1 needed no fix.
- `npm run check` exit 0: 243 tests, three of them expected to fail.

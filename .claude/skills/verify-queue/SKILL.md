---
name: verify-queue
description: Model-checks the queue, so that the model gets one call at a time, tickets run in order, and every app that asks is told how its ticket ended. Use before and after a change to Queue (submit, pump, execute, end, settle, cancel, forceClose, clear, close), runner.ts and its abort, the job and queue routes, the first ticket number, or the page's Force close, and when check-models.mjs says verify-queue failed.
---

# Verify the queue

A small TLA+ model of the queue, the apps that ask it, the person on the queue page and a server that goes down. TLC
checks it in every order the steps can happen, and a test replays each broken path on the real server.

| Rule | The harm when it breaks |
|---|---|
| `OneCallAtATime`: Wicket has one request open at a time | The quota goes twice as fast, and a wait can't be explained by the calls ahead |
| `NoTicketIsLeftBehind`: a ticket that isn't over is in the line or runs, and the line moves | An app waits for an answer nobody will give |
| `EveryAppIsTold`: an app that keeps asking hears how its ticket ended, or that it is gone | The same, seen from the app |
| `ATicketEndsOnce`: a ticket that is over stays as it ended | An app is told "cancelled", and the records say "ok" too |
| `TicketsRunInOrder`: nobody overtakes | "You're number 14" stops meaning anything |
| `ForceCloseEndsTheTicketItShows`: Force close ends the ticket its dialog named, or none | Somebody else's call is thrown away |
| `AnOldTicketIsGone`: after a restart an app hears that its ticket is gone, never about another one | An app gets the answer to another call |
| `OneTurnPerCall`: the model works once for what an app asked once | The others wait for an answer nobody reads |
| `ATicketNumberIsUsedOnce`: a number is never given out again | Two people hold number 14 |

## What it found

Six rules held in the code of 2026-12-22: the first five and `AnOldTicketIsGone`. Three broke, and all three are fixed:

- **`ForceCloseEndsTheTicketItShows`** (fixed; `Queue.closes-whatever-runs.cfg` still breaks it). The dialog asked
  "Force close ticket 12?", ticket 12 ended by itself, ticket 13 started, you confirmed. The request named no ticket, so
  13 was closed, and the page said "Force closed ticket 12." ([task
  34](../../../corpus/briefs/done/34-force-close-ends-the-ticket-it-names.md)).
- **`OneTurnPerCall`** (fixed for a caller that sends `Idempotency-Key`; `Queue.repeats-get-a-new-ticket.cfg` still
  breaks it). An app posted a call and the answer to the POST was lost. The app posted it again and got a second ticket.
  The model worked for both, and nobody read the first answer ([task
  35](../../../corpus/briefs/done/35-a-call-sent-again-gets-its-first-ticket.md)).
- **`ATicketNumberIsUsedOnce`** (fixed; `Queue.numbers-kept-at-the-end.cfg` still breaks it). Tickets 1 and 2 were out
  when the server was killed. A number was written down only when its ticket ended, so the next one was 1 again ([task
  36](../../../corpus/briefs/done/36-a-ticket-number-survives-a-kill.md)).

Each fix holds alone and with the other two, with every other rule (`Queue.fixed*.cfg`).

**One suspicion didn't come true.** Force close starts the next call in the same step, so the model could have had two.
It doesn't: `fetch` closes the connection inside `abort()`, before `forceClose()` returns, both before an answer starts
and in the middle of one. The queue itself doesn't wait for that. With a request that outlives its abort, two are open
(`Queue.slow-to-stop.cfg`), so a runner that ignores its signal for a while breaks the rule. The last two replays watch
for it. Whether Ollama Cloud stops working at once when a connection closes can't be seen from here.

## Run it

```sh
node vendor/house-style/bin/check-models.mjs run verify-queue
npx vitest run server/src/features/queue/queue.replay.test.ts
```

The first needs Java 11 or later and takes one to three minutes. In the second, a finding that isn't fixed yet is an
`it.fails`: one that turns red means the bug is gone. The test beside it does the same steps and checks what holds
before and after the fix. The model behind the queue is a stand-in there, or a small server on this machine. Nothing
calls Ollama Cloud.

## When you change the code

1. Change the model in the same way. The comment over each action names its function. One action is the code between two
   `await`s, or one request or answer on its way. Every method of `Queue` is one step, because none of them awaits. One
   that gets an `await` becomes two actions.
2. Run both commands. Read a broken rule's path with `/statechart`, then find each of its steps in the code. If a step
   can't happen there, the model is wrong; if every step can, it is a bug, and a replay shows it.
3. `node vendor/house-style/bin/check-models.mjs sync verify-queue` records the files' contents, once every run gives
   its recorded result. Run it only after steps 1 and 2, and after `npm run format:check`.

## When a finding is fixed

1. Remove `.fails` from its replay.
2. Set the fixed value in every `today` config, because each of them describes the code as it is. In `model.json` the
   finding's own `today` config becomes `holds`.
3. In the list of choices at the top of `Queue.tla`, put the new value first: the first one is the code today.
4. Keep one config with the old value that still breaks the rule. Copy the finding's `today` config first, under a name
   such as `Queue.closes-whatever-runs.cfg`.
5. Move the finding's lines above to the past tense, repoint its link to `done/`, and `sync`.

## What it covers, and what it doesn't

- Two apps with three tickets, or three apps, one time that the server goes down, and one dialog at a time. Somebody on
  the page and answers that get lost are in separate `today` configs. Both together were tried once and changed nothing.
- "over" in the model is done or failed: both take the same steps.
- **A request ends by itself,** by an answer, an error or the time limit. `EveryAppIsTold` rests on that limit in
  `runner.ts`.
- **An app that leaves without a `DELETE`** still gets its turn. That is one call of at most 120 seconds, and no rule
  forbids it.
- **Left out:** the 10 minutes an answer is kept (an app that asks less often than that hears "gone"), a full line, a number or a
  record that can't be written, the second question after an answer in the wrong format, how long a `?wait` lasts, who
  may see which ticket, and the dialog in `web/src/QueuePage.tsx` (a change there doesn't ask for another look).

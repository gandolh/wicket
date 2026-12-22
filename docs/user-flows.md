# User flows

The three flows Wicket exists for, in the words of its API and of the queue page, drawn with `/statechart`: TLC walked
every order of steps in each. What happens when these steps overlap is in the [verify-queue
skill](../.claude/skills/verify-queue/SKILL.md). The parts behind them are in [architecture.md](architecture.md).

A red state is a mistake in Wicket, and the text under the chart names the task that closes the path to it.

## An app asks the model and gets its answer

```mermaid
stateDiagram-v2
  s0: An app has a call to make
  s1: Refused, 200 calls are already waiting
  s2: Waiting, number 14, now serving 12
  s3: Running, now serving 14
  s4: Cancelled, the app is told by whom
  s5: Done, the app has its answer
  s6: Failed, the app is told why
  s7: No such job, a restart forgets every job
  [*] --> s0
  s0 --> s1: it sends the call, and the line is full
  s0 --> s2: it sends the call, and another one runs
  s0 --> s3: it sends the call, and nothing runs
  s1 --> s0: it tries later
  s2 --> s3: the tickets before it are over
  s2 --> s4: the app withdraws it, or you end it on the queue page
  s2 --> s7: Wicket restarts, and the app asks for its ticket
  s3 --> s4: the app withdraws it, or you end it on the queue page
  s3 --> s5: the model answers
  s3 --> s6: the model refuses, fails, or takes longer than 120 s
  s3 --> s7: Wicket restarts, and the app asks for its ticket
  s4 --> s0: it asks again
  s6 --> s0: it asks again
  s7 --> s0: it asks again
```

One call runs at a time, in the order of the ticket numbers. An app that asks with `?wait=25` hears of a change at once.
"The app is told by whom" is a short reason: cancelled by the caller, force closed, cleared, or the server restarted. An
app that is waiting when Wicket restarts gets that last one. An app that asks afterwards gets "no such job". Either way
it asks again.

Left out: a call the API refuses (a wrong token, a body it can't read), Wicket refusing calls while it restarts, the
second question when an answer isn't the asked JSON, and the 10 minutes an answer is kept. When the answer to the first
request is lost, a second one gets a second ticket today ([task
35](../corpus/briefs/todo/35-a-call-sent-again-gets-its-first-ticket.md)).

Read from `8605eeb`.

## Force close a stuck call

```mermaid
stateDiagram-v2
  s0: Running, ticket 12
  s1: Force close ticket 12?
  s2: Ticket 12 is over, nothing runs
  s3: Ticket 12 is over, ticket 13 runs
  s4: Force close ticket 12?, still asked while nothing runs
  s5: Force close ticket 12?, still asked while ticket 13 runs
  s6: Force closed ticket 12, nothing runs
  s7: Force closed ticket 12, ticket 13 runs
  s8: That didn’t work. Wicket may be down#59; try again.
  s9: Force closed ticket 12, says the page, but it was ticket 13
  s10: Nothing was running by then.
  [*] --> s0
  s0 --> s1: you press Force close
  s0 --> s2: ticket 12 ends by itself, and nothing runs
  s0 --> s3: ticket 12 ends by itself, and ticket 13 runs
  s1 --> s0: you press Cancel
  s1 --> s4: ticket 12 ends by itself, and nothing runs
  s1 --> s6: you confirm, and nothing runs
  s1 --> s8: you confirm, and no answer comes
  s1 --> s5: ticket 12 ends by itself, and ticket 13 runs
  s1 --> s7: you confirm, and ticket 13 runs
  s4 --> s2: the page looks again, every 2 s
  s4 --> s10: you confirm
  s5 --> s3: the page looks again, every 2 s
  s5 --> s9: you confirm
  s8 --> s2: the page looks again, and nothing runs
  s8 --> s3: the page looks again, and ticket 13 runs
  s8 --> s0: the page looks again, and it still runs
  classDef breaks fill:#ffecee,stroke:#e72e3b,stroke-width:2.5px,color:#cd2834
  class s9 breaks
```

The app of a closed ticket is told "force closed from the queue page". The connection to the model is closed before the
next ticket starts.

The red state needs ticket 12 to end by itself in the two seconds before the page notices, or while your request is on
its way ([task 34](../corpus/briefs/todo/34-force-close-ends-the-ticket-it-names.md)).

Left out: signing in, "Dismiss" on the message, a second person on the page, and the button's "Working…".

Read from `8605eeb`.

## Clear the queue

```mermaid
stateDiagram-v2
  s0: Nobody waiting
  s1: 3 waiting
  s2: Clear the queue? Nobody is waiting
  s3: Clear the queue? The 3 waiting tickets are dropped
  s4: Cleared 3 waiting tickets, their apps see them as cancelled
  s5: That didn’t work. Wicket may be down#59; try again.
  s6: Nobody was waiting.
  [*] --> s0
  [*] --> s1
  s0 --> s1: a call joins the line
  s0 --> s2: you press Clear queue
  s1 --> s0: their turn comes
  s1 --> s3: you press Clear queue
  s2 --> s0: you press Cancel
  s2 --> s3: a call joins the line
  s2 --> s5: you confirm, and no answer comes
  s2 --> s6: you confirm
  s3 --> s1: you press Cancel
  s3 --> s2: their turn comes
  s3 --> s4: you confirm
  s3 --> s5: you confirm, and no answer comes
  s5 --> s0: the page looks again, nobody waits
  s5 --> s1: the page looks again, 3 still wait
```

The running call goes on. Each app is told "the queue was cleared". The number in the message is how many tickets were
really dropped, so a ticket that joined while the dialog was open is counted, and it is dropped too.

Left out: signing in, "Dismiss" on the message, tickets that leave one by one, and the button's "Working…".

Read from `8605eeb`.

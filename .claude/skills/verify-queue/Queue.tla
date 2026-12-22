------------------------------- MODULE Queue -------------------------------
(* Wicket's queue, the apps that ask it, and the person on the queue page.  *)
(* One action is one step that nothing can interrupt: the code between two  *)
(* awaits, or one request or answer on its way. Every method of Queue runs  *)
(* to its end without an await, so each one is a single step here.          *)
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS
  Calls,       \* what the apps want to ask the model, one name for each call
  MaxTickets,  \* tickets over all lives of the server
  MaxLives,    \* 2: the server goes down once
  GoesDown,    \* how it can go down: "restart" (close() runs), "kill" (nothing runs)
  AnswersGetLost,  \* TRUE: a request is done, and its answer never arrives
  AppsLeave,       \* TRUE: an app can stop asking
  YouAreThere,     \* TRUE: somebody uses Force close and Clear queue
  \* One line for each choice: the code today, then the other way.
  Stops,       \* "in abort()"        | "later": when an aborted request is closed
  Closes,      \* "whatever runs"     | "the ticket it names"
  Repeats,     \* "get a new ticket"  | "get their first ticket"
  Numbers,     \* "kept at the end"   | "kept when given"
  Takes,       \* "the oldest"        | "the newest"
  Clears,      \* "ends them"         | "drops them"
  LateAnswers, \* "are ignored"       | "are taken"
  AsksBy       \* "id"                | "number"

VARIABLES
  q,       \* the Queue object, and the highest ticket number in the database
  answered,\* tickets whose request is over and whose execute() has not gone on
  server,  \* "up" or "closing"
  life,    \* counts the starts of the server
  app,     \* what the app of each call does
  shown,   \* the ticket in the dialog "Force close ticket 12?", or 0
  astray   \* TRUE once Force close ended a ticket that its dialog didn't name

vars == <<q, answered, server, life, app, shown, astray>>

None == 0
\* "over" is done or failed: both take the same steps, and the app reads which.
Final == {"over", "cancelled"}
Max(a, b) == IF a > b THEN a ELSE b
Range(s) == {s[i] : i \in DOMAIN s}
Without(s, id) == SelectSeq(s, LAMBDA other : other # id)
Tickets == DOMAIN q.jobs
Lives(id) == q.jobs[id].life = life

---------------------------------------------------------------------------
(* queue.ts, the private methods *)

\* settle(): the ticket ends, its record is written, and a running call that
\* is cancelled is aborted. runner.ts hands that signal to fetch, which
\* closes the connection before abort() returns: "in abort()".
Settle(s, id, how) ==
  [s EXCEPT
    !.jobs[id].status = how,
    !.jobs[id].ends = @ + 1,
    !.kept = Max(@, s.jobs[id].number),
    !.running = IF @ = id THEN None ELSE @,
    !.open = IF s.running = id /\ how = "cancelled" /\ Stops = "in abort()"
             THEN @ \ {id} ELSE @]

RECURSIVE SettleAll(_, _)
SettleAll(s, ids) ==
  IF ids = <<>> THEN s
  ELSE SettleAll(Settle(s, Head(ids), "cancelled"), Tail(ids))

\* pump(): nothing runs, so the front of the line starts, and execute() sends
\* its request in the same step.
Pump(s) ==
  IF s.running # None \/ s.waiting = <<>> THEN s
  ELSE LET id == s.waiting[IF Takes = "the oldest" THEN 1 ELSE Len(s.waiting)]
       IN [s EXCEPT
            !.waiting = Without(@, id),
            !.running = id,
            !.jobs[id].status = "running",
            !.jobs[id].ran = TRUE,
            !.open = @ \cup {id}]

\* end()
End(s, id, how) ==
  Pump(Settle([s EXCEPT !.waiting = Without(@, id)], id, how))

---------------------------------------------------------------------------
(* The apps: jobs/routes.ts *)

WantsATicket(c) ==
  \/ app[c].does \in {"wants", "heard nothing"}
  \/ app[c].does = "told" /\ app[c].read = None    \* a 404: ask again

\* POST /v1/jobs, submit(). The number comes from memory.
Submit(c) ==
  /\ server = "up"
  /\ WantsATicket(c)
  /\ LET mine == {id \in Tickets : Lives(id) /\ q.jobs[id].call = c}
         known == Repeats = "get their first ticket" /\ mine # {}
         id == IF known THEN CHOOSE one \in mine : TRUE ELSE Len(q.jobs) + 1
         job == [call |-> c, number |-> q.next, life |-> life,
                 status |-> "queued", ran |-> FALSE, ends |-> 0]
     IN /\ known \/ Len(q.jobs) < MaxTickets
        /\ q' = IF known THEN q
                ELSE Pump([q EXCEPT
                       !.jobs = Append(@, job),
                       !.waiting = Append(@, id),
                       !.next = @ + 1,
                       !.kept = IF Numbers = "kept when given"
                                THEN Max(@, q.next) ELSE @])
        /\ \E arrives \in IF AnswersGetLost THEN BOOLEAN ELSE {TRUE} :
             app' = [app EXCEPT ![c] =
                      IF arrives THEN [does |-> "asks", id |-> id, read |-> None]
                      ELSE [does |-> "heard nothing", id |-> None, read |-> None]]
  /\ UNCHANGED <<answered, server, life, shown, astray>>

\* get(): the ticket this id leads to, or None for a 404.
Found(id) ==
  IF AsksBy = "id" THEN IF Lives(id) THEN id ELSE None
  ELSE LET same == {t \in Tickets : Lives(t) /\ q.jobs[t].number = q.jobs[id].number}
       IN IF same = {} THEN None ELSE CHOOSE t \in same : TRUE

\* GET /v1/jobs/:id, once there is something to say. While close() runs, the
\* apps that are waiting for a change get their answer too.
Ask(c) ==
  /\ app[c].does = "asks"
  /\ LET found == Found(app[c].id)
     IN /\ IF found = None THEN TRUE ELSE q.jobs[found].status \in Final
        /\ app' = [app EXCEPT ![c].does = "told", ![c].read = found]
  /\ UNCHANGED <<q, answered, server, life, shown, astray>>

\* DELETE /v1/jobs/:id, cancel()
Cancel(c) ==
  /\ AppsLeave
  /\ server = "up"
  /\ app[c].does = "asks"
  /\ Lives(app[c].id)
  /\ q.jobs[app[c].id].status \notin Final
  /\ q' = End(q, app[c].id, "cancelled")
  /\ app' = [app EXCEPT ![c].does = "told", ![c].read = app[c].id]
  /\ UNCHANGED <<answered, server, life, shown, astray>>

\* The app crashed, or gave up without a DELETE.
AppStopsAsking(c) ==
  /\ AppsLeave
  /\ app[c].does \in {"asks", "heard nothing"}
  /\ app' = [app EXCEPT ![c] = [does |-> "left", id |-> None, read |-> None]]
  /\ UNCHANGED <<q, answered, server, life, shown, astray>>

---------------------------------------------------------------------------
(* The call: runner.ts, and execute() in queue.ts *)

\* The request is over: an answer, an error, or the time limit of 120 s.
RequestEnds(id) ==
  /\ id \in q.open
  /\ q' = [q EXCEPT !.open = @ \ {id}]
  /\ answered' = answered \cup {id}
  /\ UNCHANGED <<server, life, app, shown, astray>>

\* execute() goes on after `await this.run(...)`.
Execute(id) ==
  /\ id \in answered
  /\ answered' = answered \ {id}
  /\ q' = IF q.jobs[id].status = "running" \/ LateAnswers = "are taken"
          THEN End(q, id, "over") ELSE q
  /\ UNCHANGED <<server, life, app, shown, astray>>

---------------------------------------------------------------------------
(* The queue page: QueuePage.tsx, queue/routes.ts *)

\* The dialog opens for the ticket that the page's last look showed.
YouOpenForceClose ==
  /\ YouAreThere
  /\ shown = None
  /\ q.running # None
  /\ shown' = q.running
  /\ UNCHANGED <<q, answered, server, life, app, astray>>

\* POST /v1/queue/running/cancel, forceClose(). When its answer is lost, the
\* page says "try again" and the same dialog can be pressed once more.
ForceClose ==
  /\ server = "up"
  /\ shown # None
  /\ LET hit == IF Closes = "whatever runs" \/ q.running = shown
                THEN q.running ELSE None
     IN /\ q' = IF hit = None THEN q ELSE End(q, hit, "cancelled")
        /\ astray' = (astray \/ hit \notin {None, shown})
  /\ shown' \in {None} \cup (IF AnswersGetLost THEN {shown} ELSE {})
  /\ UNCHANGED <<answered, server, life, app>>

\* POST /v1/queue/clear, clear()
Clear ==
  /\ YouAreThere
  /\ server = "up"
  /\ q.waiting # <<>>
  /\ q' = [(IF Clears = "ends them" THEN SettleAll(q, q.waiting) ELSE q)
            EXCEPT !.waiting = <<>>]
  /\ UNCHANGED <<answered, server, life, app, shown, astray>>

---------------------------------------------------------------------------
(* The server goes down and comes back: app.ts, records/store.ts *)

\* close(), from the preClose hook: every ticket ends.
Close ==
  /\ "restart" \in GoesDown
  /\ server = "up"
  /\ life < MaxLives
  /\ q' = [SettleAll(q, q.waiting \o (IF q.running = None THEN <<>> ELSE <<q.running>>))
            EXCEPT !.waiting = <<>>]
  /\ server' = "closing"
  /\ UNCHANGED <<answered, life, app, shown, astray>>

\* A new Queue. firstTicket is records.maxTicket() + 1.
NewQueue ==
  /\ q' = [q EXCEPT !.waiting = <<>>, !.running = None, !.open = {},
                    !.next = q.kept + 1]
  /\ answered' = {}
  /\ server' = "up"
  /\ life' = life + 1
  /\ UNCHANGED <<app, shown, astray>>

Start == server = "closing" /\ NewQueue

\* The process or the machine dies, and the server starts again.
Kill == "kill" \in GoesDown /\ life < MaxLives /\ NewQueue

---------------------------------------------------------------------------
Init ==
  /\ q = [jobs |-> <<>>, waiting |-> <<>>, running |-> None, open |-> {},
          next |-> 1, kept |-> 0]
  /\ answered = {}
  /\ server = "up"
  /\ life = 1
  /\ app = [c \in Calls |-> [does |-> "wants", id |-> None, read |-> None]]
  /\ shown = None
  /\ astray = FALSE

Next ==
  \/ \E c \in Calls : Submit(c) \/ Ask(c) \/ Cancel(c) \/ AppStopsAsking(c)
  \/ \E id \in 1..MaxTickets : RequestEnds(id) \/ Execute(id)
  \/ YouOpenForceClose
  \/ ForceClose
  \/ Clear
  \/ Close
  \/ Start
  \/ Kill

\* A request ends by its time limit, a promise goes on, an app that asks keeps
\* asking, and a server that went down comes back.
Spec ==
  /\ Init
  /\ [][Next]_vars
  /\ WF_vars(\E id \in Tickets : RequestEnds(id))
  /\ WF_vars(\E id \in Tickets : Execute(id))
  /\ \A c \in Calls : WF_vars(Ask(c))
  /\ WF_vars(Start)

---------------------------------------------------------------------------
(* The rules *)

\* 1. Wicket has one request open at a time.
OneCallAtATime == Cardinality(q.open) <= 1

\* 2. A ticket that isn't over is in the line or runs, and the line moves.
NoTicketIsLeftBehind ==
  /\ \A id \in Tickets : Lives(id) =>
       /\ q.jobs[id].status = "queued" => id \in Range(q.waiting)
       /\ q.jobs[id].status = "running" => q.running = id
  /\ q.waiting # <<>> => q.running # None

ATicketEndsOnce == \A id \in Tickets : q.jobs[id].ends <= 1

EveryAppIsTold == \A c \in Calls : app[c].does = "asks" ~> app[c].does # "asks"

\* 3. Nobody overtakes.
TicketsRunInOrder ==
  \A one, two \in Tickets :
    one < two /\ q.jobs[one].life = q.jobs[two].life /\ q.jobs[two].ran
      => q.jobs[one].status # "queued"

\* 4.
ForceCloseEndsTheTicketItShows == ~astray

\* 5. An app reads its own ticket, or that it is gone, and gone means a restart.
AnOldTicketIsGone ==
  \A c \in Calls : app[c].does = "told" =>
    \/ app[c].read = app[c].id
    \/ app[c].read = None /\ q.jobs[app[c].id].life < life

\* 6. The model works once for what an app asked once.
OneTurnPerCall ==
  \A c \in Calls, l \in 1..life :
    Cardinality({id \in Tickets : q.jobs[id].call = c /\ q.jobs[id].life = l
                                  /\ q.jobs[id].ran}) <= 1

\* 7. api.md: a ticket number is "never reused, even across restarts".
ATicketNumberIsUsedOnce ==
  \A one, two \in Tickets : one # two => q.jobs[one].number # q.jobs[two].number
=============================================================================

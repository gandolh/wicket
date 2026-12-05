---
summary: What an unslop pass would change in Wicket's UI text and look, researched 2026-12-01 (brief 23, nothing changed). The words are nearly clean (1 Change, 3 Owner, 15 Keep of 19 findings; no AI vocabulary, no em dash, no exclamation mark, no emoji; the page shows no server text). The look is clean (detector 0 hits on 34 files, with and without config; 13 judged findings, 12 Keep, 1 Owner, 0 Change). Built 2026-12-05 as brief 26 with the recommended owner calls (curly apostrophes; keep the rest).
updated: 2026-12-05
---

# AI tells in Wicket's text and look

Research for [brief 23](../briefs/done/23-find-the-ai-tells-in-the-ui-text.md). Nothing outside `corpus/` changed. The one
Change finding is in [the todo](../todos/unslop-the-ui.md). The owner approved it on 2026-12-05 and
[brief 26](../briefs/done/26-unslop-the-ui.md) built it with each owner call's recommendation: curly apostrophes, keep
"aborts" (and drop it from the glossary's `_Avoid_`), keep the passive lines, keep the account page plain. Quoted strings are copied
from the source as of 2026-12-01.

## Summary

| Part | Measure | Count |
|---|---|---|
| Words | UI strings read (hand count; each ternary branch and template literal once) | about 140 |
| Words | Files read | 27 non-test files in `web/src/` plus `web/index.html`; 8 server files read at their message sites |
| Words | Findings | 19: 1 Change, 3 Owner, 15 Keep |
| Words | Change and Owner, by pattern | 28 (dense sentence): 1. 19 (curly quotes): 1. 11 (a word the glossary avoids): 1. 29 (passive): 1 |
| Look | Files given to the detector, all of kinds it scans | 34 (18 `.tsx`, 14 `.ts`, 1 `.css`, 1 `.html`; 7 are tests) |
| Look | Detector hits, by rule | 0 (none in any rule), with config and with `--no-config` |
| Look | Judged findings | 13: 0 Change, 12 Keep, 1 Owner |

Wicket has very little slop. Its words are short, name the cause or the next step, and the board drew most of the
queue page word for word. The one mechanical difference is the apostrophe: the board drew curly ones and the code has
straight ones, so there is no curly quote to remove. The look was approved on the board and the code follows it; the
detector had nothing to rule on, so the look findings are hand-read.

## What was searched

- **Words.** `web/src/` (27 non-test files), `web/index.html`, and the server's error sites (`server/src/plugins/errors.ts`,
  `server/src/plugins/app-tokens/index.ts`, `server/src/features/jobs/routes.ts`, `server/src/features/queue/routes.ts`,
  `server/src/features/queue/format.ts`, `server/src/features/queue/runner.ts`, `server/src/features/metrics/routes.ts`,
  `server/src/config.ts`). Not searched: tests, comments, the corpus, seed data, and prompts or model answers.
  The page shows no server text: `web/src/QueuePage.tsx:45` and `web/src/messages.ts` write every message the person
  reads, and `web/src/api.ts:37` builds an error text that no screen prints. `web/index.html` has a title and no meta
  description, and Wicket has no web manifest, so there was nothing to read there.
- **Greps** over `web/src/`: `—`, `–`, `…`, `“ ” ‘ ’`, `!` in strings, emoji ranges, hyphen used as a dash, the AI
  vocabulary (the skill's lists plus additionally, crucial, delve, enhance, seamless, robust, leverage, utilize,
  empower, elevate, unlock, journey, vibrant, effortless, powerful) and the UI phrases (`Oops`, `Whoops`, `Uh oh`,
  `Successfully`, `Something went wrong`, `Please `, `Welcome to`, `Get started`, `Let's`, `Click here`). Only `…`
  matched, on nine loading strings (Keep 14). Then every UI file was read and every thing the interface names was
  listed with its names.
- **Look.** On 2026-12-01, from the repo root:
  `node <run folder>/impeccable/scripts/detect.mjs --json web/src web/index.html`. Stderr was empty, so it did not
  run degraded. Result `[]`. Again with `--no-config --no-design-system --no-inline-ignores`: `[]`. The repo has no
  impeccable config file and no `DESIGN.md`, so both runs loaded the same rules. The detector reads `.html`, `.css`,
  `.jsx`, `.tsx`, `.js`, `.ts`, `.vue`, `.svelte` and `.astro`, so all 34 files were in scope. Wicket has no PHP or other
  template. The JSON stayed in the session scratchpad. The stylesheet and the components were then read by hand
  against the product slop test.
- **The approved design.** `design/estate-redesign/` (README, directions, critiques, board notes, and the twins in
  `design/estate-redesign/work/wicket/twins/`, whose `direction-light.html` draws every state and notice). `docs/design.md` records the
  controls. `corpus/wiki/glossary.md` was read for the naming findings.
- **Left out.** Rendered checks (contrast at real sizes, overflow, motion) need a running app.

## The words, before and after

Change finding (in the todo):

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `web/src/QueuePage.tsx:182` | `Nobody is waiting right now; clearing drops any ticket that joins before you confirm.` (the Clear queue dialog when nothing waits) | `Nobody is waiting. Clearing drops any ticket that joins before you confirm.` | 28 |

The board drew the dialog with three waiting, not with none, so this sentence is undrawn. Two clauses joined by a
semicolon read as one dense line. Splitting them keeps every fact: nobody waits, and a ticket that joins before the
confirm is dropped too. It is 6 characters shorter.

Keep rows, each with its reason:

| # | File and line | Text | Reason |
|---|---|---|---|
| 5 | `web/src/QueuePage.tsx:177,217,227,228,208`; `web/src/QueueView.tsx:56` | `Clear the queue?`, `Calls per app`, `Recent calls`, `Counts and timings only. Wicket keeps no prompt or answer.`, `Loading the queue…`, `Now serving` | Word for word on the board's twins and direction sheet |
| 6 | `web/src/QueuePage.tsx:150,195,196` | `Force closed ticket ${running.ticket}.`, `Nothing was running by then.`, `Nobody was waiting.`, `Cleared N waiting ticket(s).` | The first two are drawn; the other two use the same form for the same action |
| 7 | `web/src/QueuePage.tsx:111-113` | `Wicket's API isn't answering.` then ` Showing what it said at 10:30:02 AM.` then `Trying again every few seconds.` | Drawn on the API-down screens; its only tell is the apostrophe (Owner 2). "Every few seconds" is true: the queue polls every 2 s (`QUEUE_MS`, line 15) |
| 8 | `web/src/messages.ts:13-89` | 24 sign-in and account messages, from `Wrong username or password.` to `Your session ended. Sign in again.` | Plain; each names the cause or the next step; none is drawn, none has a tell |
| 9 | `web/src/messages.ts:26,87` | `Couldn't sign in. Try again.` and `That didn't work. Try again.` | The fallback for a code the app doesn't know, so there is no cause to name. The queue notice at `QueuePage.tsx:45` uses the same phrase and is drawn |
| 10 | `web/src/messages.ts:37,54,81` | `Sign in with Ward isn't set up right on this server. Sign in with your password.` and `Ward isn't set up right on this server. Check the WARD_OIDC settings.` | One cause in one wording; the first two say what to do instead, the third names the settings |
| 11 | `web/src/messages.ts:3`; `web/src/AuthGate.tsx:22` | `Wicket can't be reached. Check your connection and try again.` | Same text twice, not two wordings. The gate's copy could use the constant; that is a code change, not a text one |
| 12 | `web/src/AccountPage.tsx:55` | `Ward is linked. You can sign in with it from now on.` | "From now on" is the fact: the link stays |
| 13 | `web/src/AccountPage.tsx:37` | `← Back to the queue` | A back link with an arrow character, the standard form; not an emoji |
| 14 | `web/src/QueueView.tsx:97,37` | `Not chosen yet` (a running call) and `not started` (a failed call) | The board's note keeps both: they are two states |
| 15 | `web/src/components/ui/ConfirmDialog.tsx:64`, `web/src/LoginPage.tsx:118`, `web/src/QueuePage.tsx:208` | `Working…`, `Opening Ward…`, `Loading the queue…` | Each names a real wait; `Working…` is drawn |
| 16 | `web/src/AccountPage.tsx:18`, `web/src/LoginPage.tsx:22`, `web/src/QueuePage.tsx:37` | `Account · Wicket`, `Sign in · Wicket`, `(N waiting) Wicket` | A separator in a page title; the count in the tab is useful |
| 17 | `web/src/QueueView.tsx:8` and the page | `OK`, `Failed`, `Cancelled`; `Ticket`, `Waited`, `Ran` | Drawn. "Ticket" is the glossary's term for the number and also names a queued call ("waiting tickets"); the glossary does the same in its Clear queue entry, and the board approved it |
| 18 | `web/src/LoginPage.tsx:78,95`, `web/src/LinkWard.tsx:43` | `Enter your username.`, `Enter your password.`, `Enter your password to link Ward.` | Plain field errors with the next step; the first two are drawn |
| 19 | the server's error bodies | see the contract list below | A string another program reads; never printed by this page |

The contract list for row 19. They are Keep because Wicket's callers build on them
([api.md](api.md), "Errors") and none reaches the screen. just-a-bot and ro-housing match the `code` field
(`queue_full`), not the message, but they may show the message, so a wording change is an Owner call.

| File and line | `message` or `error` text |
|---|---|
| `server/src/plugins/errors.ts:16` | `Wicket hit an error; see its log` |
| `server/src/plugins/errors.ts:13` | `no route ${request.method} ${pathOf(request.url)}` |
| `server/src/plugins/app-tokens/index.ts:17` | `send your app's token as Authorization: Bearer <token>` |
| `server/src/features/jobs/routes.ts:20` | `no such job for this app (a restart forgets every job)` |
| `server/src/features/jobs/routes.ts:39` | `` `${error.limit} jobs are already waiting; try again later` `` |
| `server/src/features/jobs/routes.ts:43` | `Wicket is restarting; try again in a moment` |
| `server/src/features/queue/routes.ts:30` | `open Wicket's page from its own address` |
| `server/src/features/queue/format.ts:58` | `the model's answer was not valid JSON after one retry` |
| `server/src/features/queue/runner.ts:109` | `the cloud model can't be asked: OLLAMA_API_KEY is not set` |

They are lowercase and terse for a program's reader, except `Wicket is restarting` and `Wicket hit an error`, which
start with a capital. That is a contract detail, not a tell.

## The look, before and after

The detector had nothing to rule on, so these are hand-read findings. "Drawn" means the twins and `docs/design.md`
show it.

| File and line | What is there | Verdict | Rule or test point |
|---|---|---|---|
| `web/src/components/Card.tsx:21`, `web/src/QueueView.tsx:43`, `web/src/gate.ts:3`, `web/src/QueuePage.tsx:55,92,207` | A 1 px `line-strong` edge with `shadow-card` (a 1 px and a 2 px, 8 px soft shadow in light, none in dark) on cards, banner and header | Keep: drawn as elevation 1; the board's contrast table needs the edge and the shadow to lift a card 1.14 against the page | Thin border with a wide soft shadow |
| `web/src/components/ui/ConfirmDialog.tsx:47` | The dialog with `shadow-dialog` (6 px, 16 px) | Keep: the critic ruled the hit on the dialog a false positive, "the recorded elevation 2" | Thin border with a wide soft shadow |
| `web/src/styles/index.css:95-99` | `scroll-edge`: a linear and a radial gradient under Waiting's scroll box | Keep: drawn, "a soft shadow at the foot of the scroll box says there is more"; not gradient text | Glows and halos |
| `web/src/QueueView.tsx:126`, `web/src/QueuePage.tsx:166` | The `next` chip and the count pill | Keep: drawn; they sit in a table cell and a card title, not above a heading | Eyebrow chip |
| `web/src/QueuePage.tsx:107` | A circle-and-bar icon in the API-down banner | Keep: the twin has the same SVG; a status icon beside text, not a tile over a heading | Icon tile over heading |
| `web/src/QueueView.tsx:56` | `Now serving` as a small muted label above the numeral | Keep: drawn; a label for a figure, not a kicker | Eyebrow |
| `web/src/QueuePage.tsx:176` | Clear queue is 36 px tall (`min-h-9`) beside 40 px buttons | Keep: the twin sets `.clr{min-height:36px}` | One control styled two ways |
| `web/src/LoginPage.tsx:8`, `web/src/LinkWard.tsx:6` | The same `INPUT` class string in two files | Keep: identical, so not inconsistent | One control styled twice |
| `web/src/AccountPage.tsx:30`, `web/src/QueuePage.tsx:243` | The back link is underlined; the header's account link is not until hover | Keep: an inline link against a header nav link | One control styled two ways |
| `web/src/styles/index.css:57` | Reddit Sans for labels and titles, Reddit Mono for figures | Keep: the board's type decision; mono carries figures only | Display font in labels |
| `web/src/QueuePage.tsx:55` | The sticky header bar with `shadow-card` | Keep: drawn as the conventional header | Border and shadow |
| `web/src/QueuePage.tsx:159`, `web/src/QueueView.tsx:84` | The Waiting card holds a table; the live card holds a Running block with a top rule | Keep: a table or a rule inside a card is its body, not a card in a card | Cards in cards |
| `web/src/AccountPage.tsx:27` | The account page is bare text on the page ground, with no card | Owner (below) | Invented structure, or a missing island |

Searched and not found: side stripes (`border-l-`, `border-r-`, `border-s-`), gradient text, a purple-to-blue palette
(the accent is plum `#7d2668`), numbered section labels, bounce or pulse, all-caps body text, emoji used as icons,
display fonts. Title case: the grep found only proper names (`Ward`, `Wicket`).

## Owner calls

1. **Curly apostrophes.** 15 source lines in 3 files hold a straight `'` (`web/src/messages.ts` 11, `web/src/QueuePage.tsx`
   3, `web/src/AuthGate.tsx` 1) and none holds a curly one; the twins draw them curly
   (`Wicket’s API isn’t answering.`, `That didn’t work.`, `shelfmark’s call`). Estate-wide call, recommend keep curly (the approved board
   chose it, and the other apps carry it). Here it means changing the code to match the board; no test asserts these
   strings. Straight follows the skill's pattern 19 and costs nothing.
2. **"Aborts" in the Force close dialog.** `web/src/QueuePage.tsx:136` says `Wicket aborts {running.app}'s call`.
   The glossary lists "abort" under `_Avoid_` for Force close ("fine in code, not in the UI"). The board drew it
   (`Wicket aborts shelfmark’s call to gpt-oss:120b`) nine days after the glossary entry.
   - Keep "aborts": the later approval wins, and it is exact.
   - Reword to "Wicket stops {app}'s call", which follows the glossary.
   - Recommendation: keep, and drop "abort" from the glossary's `_Avoid_` line when someone next edits it.
3. **Passive voice in the Clear queue dialog.** `web/src/QueuePage.tsx:184,185` say `The waiting ticket is dropped,
   and its app sees it as cancelled.` and `The ${waiting} waiting tickets are dropped, and their apps see them as
   cancelled.` (pattern 29). Both are drawn word for word.
   - Keep: the actor is Wicket and obvious, the critic praised the dialog for keeping today's words.
   - Write "Wicket drops the waiting ticket, and its app sees it as cancelled."
   - Recommendation: keep.
4. **The account page's structure** (look). It is a bare column on the page ground, while the queue page and the sign-in
   page use cards. The board never drew it (`docs/design.md`, "Screens the board never drew").
   - Keep it plain: three facts, a theme control and two buttons need no card.
   - Put it in a card with a head band, like the queue page's sections.
   - Recommendation: keep; it is not a tell, and a one-card page adds a border around nothing.

## What the pass would do

- **Files.** `web/src/QueuePage.tsx` (the one Change, line 182). If the owner takes Owner call 1: `web/src/messages.ts`,
  `web/src/QueuePage.tsx` and `web/src/AuthGate.tsx` as well.
- **Tests and selectors.** None assert the Change string. `web/src/LinkWard.test.tsx` and
  `web/src/components/ui/ConfirmDialog.test.tsx` match other strings that stay.
- **Deploy.** A web build only, `node cli.ts wicket deploy` from vps-deploy (the page is static; no server file
  changes). The server's error bodies stay as they are, since callers build on them.
- **Size.** Sonnet, one commit; the Change is one line.

## Found while reading

Outside the counts, since none has a pattern number.

- The direction sheet draws a `Queue empty` title above `Nobody waiting.` in the empty Waiting card, and says it is
  "the one new string". `web/src/QueueView.tsx:110` has `Nobody waiting.` only. Built less than drawn.
- `docs/design.md:39` says "Buttons are 40 px tall", while Clear queue is 36 px at `web/src/QueuePage.tsx:176`, as the
  twin draws it. The doc misses one exception.
- `web/index.html:6` has a `<title>` and no meta description. Wicket sits behind a sign-in, so a description does nothing.

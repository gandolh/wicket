# Images

How each image was made, so the next refresh is a re-run. Re-take an image
when the screen it shows changes.

| File | Shows | How to reach that state | Viewport | Data | Taken |
|---|---|---|---|---|---|
| hero.webp | The queue page with a call running and two waiting, light theme | The recipe below: one short call, then one "quota check" (it fails with a 429), then a "slow" call and two short ones, all from `just-a-bot` | 1200×690 @2x | dummy prompts and account, stand-in cloud | 2026-12-25 |
| phone.webp | The same page on a phone | Same state | 390×844 @2x | same | 2026-12-25 |
| clear-queue-confirm.webp | The Clear queue dialog, dark theme | Same state, press Clear queue | 1200×690 @2x | same | 2026-12-25 |
| after-force-close.webp | The page after Clear queue and Force close, dark theme | Confirm the dialog, then Force close and confirm | 1200×690 @2x | same | 2026-12-25 |
| architecture.svg | How a call moves through Wicket | Hand-written SVG, this file is the source | 1200×630 viewBox | none | 2026-11-04 |

## Recipe

The screenshots need calls that stay running and waiting, which a real cloud
call won't do on cue. [`stand-in-cloud.mjs`](stand-in-cloud.mjs) answers
Ollama's chat API on loopback instead: slowly when the prompt says "slow",
with a 429 when it says "quota", and quickly otherwise. It is not a model and
sends nothing anywhere.

1. `node docs/images/stand-in-cloud.mjs` (listens on 127.0.0.1:11999).
2. In another terminal, with a scratch database and throwaway tokens:

   ```bash
   export WICKET_DB=/tmp/wicket-shots.sqlite
   export WICKET_APP_TOKENS="just-a-bot=$(openssl rand -hex 32)"
   export OLLAMA_API_KEY=stand-in WICKET_CLOUD_URL=http://127.0.0.1:11999
   SEED_USERNAME=demo SEED_PASSWORD=<any throwaway> npm run seed -w @wicket/server
   npm run dev
   ```

3. Post the calls in the table with `curl` (the job example in
   [getting-started.md](../getting-started.md)), sign in as `demo` at
   <http://localhost:5179/wicket/>, and capture.

Capture method, 2026-12-25: one Playwright script outside the repo did it all. It posted the five calls with `fetch`
(2.5 s after the first, 1.5 s after the second, then the last three at once), opened the page with `wicket.theme` set
before loading, signed in as `demo` and took each picture of the viewport with the pointer in the corner. Clear queue
and Force close each open an `alertdialog`; their confirm buttons carry the same names. Then
`ffmpeg -i shot.png -c:v libwebp -quality 82 <file>.webp`. The run takes under 15 s, well inside the stand-in's 90 s
"slow" call. A second run needs a fresh database and server, or the ticket numbers move on.

The page shows the account name top right and the app names in the tables, so use a throwaway account and dummy tokens,
never a real account.

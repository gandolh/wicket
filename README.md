# Wicket

One queue for every LLM call a small set of self-hosted apps makes. It holds the Ollama key, puts every call in one first-come-first-served line with a ticket number, and runs one call at a time.

<p align="center">
  <img src="docs/images/hero.webp" width="100%" alt="The Wicket queue page: a card reading Now serving 3, 2 waiting, with the running call from just-a-bot to gpt-oss:120b and a Force close button, a Waiting card with tickets 4 and 5 and a Clear queue button, and beside them Calls per app for the last 24 hours and two recent calls, one failed and one OK">
</p>

**Status:** Personal tool, built 2026-11-04 and running on the owner's VPS; the last rollout the corpus records was on 2026-11-28. Since then the colour mode's own key, the shared theme library and a pass over the page's wording are built on `main` and wait for a deploy; the images show `main` on 2026-12-06. Today one app calls it, just-a-bot, the owner's Discord bot. Putting it on a VPS is in [docs/owner-setup.md](docs/owner-setup.md).

A wicket is the small door in a big gate that lets people through one at a time.

## What it does

- Takes chat calls from apps over HTTP, each app with its own bearer token, and answers with a ticket number: "you're number 14, now serving 12".
- Runs one call at a time, in ticket order, on Ollama Cloud. When the cloud fails (an error, a timeout, a spent quota), the call fails with the reason and the next ticket runs.
- Keeps a record of every call with counts and timings only: the app, the ticket, the model, the wait, the run time and how it ended. Never the prompt or the answer.
- Shows the queue on a page behind sign-in, with **Force close** for a stuck call and **Clear queue** for everything waiting.
- Serves a small Prometheus `/metrics` on the box's loopback.

Without it, every app keeps its own copy of the key and two apps calling at once compete for one quota with nobody seeing it. Callers never choose a model, there is no model on the box, and there are no priorities or streaming. The queue lives in memory, so a restart cancels whatever waits.

## Screenshots

| Clear queue asks first | After a force close |
|---|---|
| ![The Clear the queue? dialog: the 2 waiting tickets are dropped and their apps see them as cancelled; the running call goes on, use Force close for that; Cancel and Clear queue buttons](docs/images/clear-queue-confirm.webp) | ![The queue page after Force close: a "Force closed ticket 3" note, nothing running, nobody waiting, and the recent calls show tickets 3 to 5 cancelled, ticket 2 failed and ticket 1 OK](docs/images/after-force-close.webp) |

The app, prompts and account are dummies, and the calls went to a stand-in for the cloud that sends nothing anywhere. How each image was made: [docs/images/shots.md](docs/images/shots.md).

## How it works

Three npm workspaces. `shared` is the API contract as zod schemas. `server` is a Fastify API with SQLite for the records and the accounts; it holds the queue and talks to Ollama. `web` is the React page, which polls the API. On a VPS it runs as one container, and every call goes out to Ollama Cloud. More in [docs/architecture.md](docs/architecture.md).

```bash
curl -X POST "$WICKET_URL/v1/jobs" -H "Authorization: Bearer $WICKET_TOKEN" \
  -H 'content-type: application/json' \
  -d '{"messages":[{"role":"user","content":"Say hi"}]}'
# 202 {"id":"…","ticket":14,"nowServing":12,"position":2,"status":"queued"}

curl "$WICKET_URL/v1/jobs/<id>?wait=25" -H "Authorization: Bearer $WICKET_TOKEN"
# {"id":"…","ticket":14,"nowServing":14,"position":0,"status":"done","result":{"text":"Hi!","model":"gpt-oss:120b"}}
```

The full contract is in [corpus/wiki/api.md](corpus/wiki/api.md).

## Run it locally

Requires Node 24 or later. Answers need an Ollama Cloud key in `OLLAMA_API_KEY`; without one, every call fails with that reason and the rest still works.

```bash
npm install
cp .env.example .env            # then fill WICKET_APP_TOKENS, and OLLAMA_API_KEY if you have one
npm run seed -w @wicket/server  # your local account; asks for a username and password
npm run dev                     # API on 127.0.0.1:8808, page on http://localhost:5179/wicket/
```

Full setup, the settings, tests, "Sign in with Ward" and the container check: [docs/getting-started.md](docs/getting-started.md).

## Project layout

| Path | What lives there |
|---|---|
| `shared/` | The API contract as zod schemas |
| `server/` | The Fastify API: queue, providers, records, sign-in, `/metrics` |
| `web/` | The queue page (React, Vite) |
| `infrastructure/` | The API's Dockerfile and compose file |
| `docs/` | Guides and the images used here |
| `docs-site/` | The Docusaurus docs site, built from the corpus and the code |
| `corpus/` | The project wiki: decisions, status, the briefs that built it |

## Docs

- [docs/](docs/README.md): guides, the architecture diagram and the images used here
- [docs/owner-setup.md](docs/owner-setup.md): putting Wicket on a VPS, and everything the deploy stack needs
- Docs site: `npm run docs` builds it into `docs-site/dist` (not deployed yet)
- [Project wiki](corpus/index.md): decisions, glossary, the API contract, status and the briefs that built it

## License

[MIT](LICENSE)

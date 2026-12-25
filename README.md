# Wicket

One queue in front of one LLM, for a handful of self-hosted apps. The apps send their chat calls to Wicket; it holds the
Ollama Cloud key, gives every call a ticket number and runs them one at a time.

<p align="center">
  <img src="docs/images/hero.webp" width="100%" alt="The queue page: a card reading Now serving 3, 2 waiting, with the running call from just-a-bot and a Force close button; tickets 4 and 5 under Waiting with a Clear queue button; beside them the calls per app for the last 24 hours and two recent calls, one failed on quota and one OK">
</p>

**Status:** Personal tool, live since November 2026 on its owner's server. One app calls it today, the Discord bot
just-a-bot. A small docs site builds from this repo and isn't published yet.

A wicket is the small door in a big gate that lets people through one at a time.

## What it does

- An app posts messages with its own bearer token and gets a ticket back: you're number 14, now serving 12.
- Calls run in ticket order, one at a time. If the cloud answers with an error, runs out of quota or takes too long,
  that call fails with the reason and the next one starts.
- Every call leaves a record of who asked, how long it waited, how long it ran and how it ended. The prompt and the
  answer are never written down.
- The page, behind sign-in, shows the line as it moves. You can force close a stuck call or clear everyone who waits.
- Prometheus can read `/metrics` from the same machine, and only from there.

Without a queue, each app carries a copy of the key and two of them can spend the same quota at once without anyone
noticing. Wicket stays small on purpose. Callers can't pick a model or a priority, answers don't stream, and no model
runs on the server. The line lives in memory, so a restart cancels whoever was waiting.

## Screenshots

| Clearing the queue asks first | After a force close |
|---|---|
| ![The dialog Clear the queue?: the 2 waiting tickets are dropped and their apps see them as cancelled, the running call goes on](docs/images/clear-queue-confirm.webp) | ![The page in the dark theme after ticket 3 was force closed: nothing runs, nobody waits, and the recent calls list tickets 3 to 5 as cancelled](docs/images/after-force-close.webp) |

<p align="center">
  <img src="docs/images/phone.webp" width="38%" alt="The queue page on a phone: now serving, the running call, the waiting tickets and the calls per app in one column">
</p>

The account and the calls are dummies, and the "cloud" was a script on the same machine.
[docs/images/shots.md](docs/images/shots.md) has the recipe.

## How it works

`shared` holds the API contract as zod schemas. `server` is a Fastify API that keeps the queue in memory, writes the
records to SQLite and talks to Ollama Cloud. `web` is a React page that polls the API. In production the API is one
container.

An app makes two calls:

```bash
curl -X POST "$WICKET_URL/v1/jobs" -H "Authorization: Bearer $WICKET_TOKEN" \
  -H 'content-type: application/json' \
  -d '{"messages":[{"role":"user","content":"Say hi"}]}'
# 202 {"id":"…","ticket":14,"nowServing":12,"position":2,"status":"queued"}

curl "$WICKET_URL/v1/jobs/<id>?wait=25" -H "Authorization: Bearer $WICKET_TOKEN"
# {"id":"…","ticket":14,"nowServing":14,"position":0,"status":"done","result":{"text":"Hi!","model":"gpt-oss:120b"}}
```

The second one waits up to 25 seconds for the answer, so an app doesn't have to poll. The whole contract is in
[corpus/wiki/api.md](corpus/wiki/api.md), and [docs/architecture.md](docs/architecture.md) follows one call through the
parts.

## Run it locally

You need Node 26 or later. Real answers also need an Ollama Cloud key in `OLLAMA_API_KEY`. Without one, every call fails
and says so, and everything else works.

```bash
npm install
cp .env.example .env            # fill WICKET_APP_TOKENS, and OLLAMA_API_KEY if you have one
npm run seed -w @wicket/server  # makes your local account, asks for a username and password
npm run dev
```

The page is at <http://localhost:5179/wicket/> and the API at `127.0.0.1:8808`.
[docs/getting-started.md](docs/getting-started.md) covers the settings, a first call, the tests, sign-in with Ward and
the container.

## Project layout

| Path | What lives there |
|---|---|
| `shared/` | The API contract |
| `server/` | The queue, the call to the cloud, the records, sign-in and `/metrics` |
| `web/` | The queue page |
| `infrastructure/` | The API's Dockerfile and compose files |
| `docs/` | Guides, and the images used here |
| `docs-site/` | A Docusaurus site built from the wiki and the code |
| `corpus/` | The project's wiki and the briefs that built it |

## Docs

- [docs/](docs/README.md): the guides and the architecture diagram
- [docs/owner-setup.md](docs/owner-setup.md): putting it on a server
- [corpus/](corpus/index.md): decisions, glossary, the API contract and where things stand

## License

[MIT](LICENSE)

# Task 25: The local container check answers calls through the stand-in cloud

**Depends on:** none.
**Builder:** Sonnet. One compose file, two lines in a script, one step of the guide.
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-05, while a Docker copy of the box tried brief 24. The owner asked for "a local setup for wicket", with
the box simulated in containers.

## Context

`docs/owner-setup.md` section 4 runs the image locally as the compose project `wicket-smoke`. With no
`OLLAMA_API_KEY` every call ends `failed`, so the check proves the queue and the tokens but never shows an answer.
Leaving the key in spends real cloud calls. The stand-in cloud in `docs/images/stand-in-cloud.mjs` answers like Ollama
Cloud ("A stand-in answer.", or after 90 s for a prompt with "slow" in it), but it listens on `127.0.0.1`, which a
container can't reach, and section 4 only points at it for the screenshots.

## Decisions

All settled. None of them is open.

- **A third compose file, `infrastructure/docker-compose.stand-in.yml`**, adds a `stand-in-cloud` service on
  `node:24.22.1-alpine` that runs the script read-only from `docs/images/`, and sets `OLLAMA_API_KEY: stand-in` and
  `WICKET_CLOUD_URL: http://stand-in-cloud:11999` on `wicket-api`. The `environment:` block wins over `.env`, so a
  real key in `.env` is never sent anywhere with this file on.
- **The script takes `HOST` from the environment**, default `127.0.0.1` as before; the compose file sets `0.0.0.0`.
  `PORT` already came from the environment.
- **Section 4 shows both runs**: without the file a call ends `failed` as before; with it the same call ends `done`
  with the stand-in's text. The screenshots' recipe in `docs/images/shots.md` is unchanged.
- **Not for the box.** vps-deploy's stack uses `docker-compose.yml` alone; the file's own comment says so.

## Files you OWN

- `infrastructure/docker-compose.stand-in.yml` (new), `docs/images/stand-in-cloud.mjs` (the `HOST` line),
  `docs/owner-setup.md` (section 4).
- Corpus: [status.md](../../wiki/status.md), [log.md](../../log.md).

## Files you must NOT touch

- `infrastructure/docker-compose.yml`, `infrastructure/Dockerfile`, the server, the web app.

## Acceptance

- [ ] With the three compose files, a call sent with the `.env` token ends `done` with "A stand-in answer."
- [ ] Without the stand-in file, the same call ends `failed` with the missing-key reason, as before.
- [ ] `npm run check` exits 0; `bash corpus/lint.sh` passes; `npm run docs` exits 0.

## Owner steps

- None. It is a local check; nothing on the box changes. `node cli.ts wicket-docs deploy` publishes the guide's new
  step with brief 24's.

## Owner decisions

- Asked 2026-12-05 (owner): "Do a local setup for wicket and update the code accordingly to work. Simulate an remote
  environment with docker containers". The shape is the controller's call.

## Outcome (2026-12-05)

Built as briefed. The compose file carries a comment that it is for the local check only and that its environment wins
over `.env`. Section 4's step 5 now ends with the stand-in run: `$C down`, the third file added to `C`, `$C up -d`.

Run as section 4 writes it, as the project `wicket-smoke` with `--no-build` (the `wicket-api:1.0` image built earlier
in this session from the same server code; the Dockerfile and server are unchanged): health `{"ok":true}`; one call
without the stand-in ended `failed`, "the cloud model can't be asked: OLLAMA_API_KEY is not set"; with it, `done`,
`{"text":"A stand-in answer.","model":"gpt-oss:120b"}`, `wicket-api` healthy; a prompt with "slow" was `running` after
a 3-second wait. Torn down with `down -v --remove-orphans`.

**Ticket:** none moved; the board was not reachable from this session.
**Commits:** this commit.
**Checks run:** the two runs above; `npm run check` (exit 0); `bash corpus/lint.sh --index` and `bash corpus/lint.sh`;
`npm run docs`.
**Checks skipped:** `up --build` (the image was already built and its inputs are unchanged).
**Owner steps:** none; `node cli.ts wicket-docs deploy` publishes the guide with brief 24's.

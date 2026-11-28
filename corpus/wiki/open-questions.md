---
summary: Calls a build made on its own, each taken the conservative way, for the owner to confirm or change. Nothing is open since 2026-11-28, when the docs site staying a separate package (not a root workspace) was settled as a technical call. The Ollama image question was answered on 2026-11-04 by dropping the backup, and the owner kept all six calls from the first build; their history is in log.md.
updated: 2026-11-28
---

# Open questions

Delete an entry the moment the owner answers it. Its history goes to `log.md`.

Nothing is open.

## The docs site is not a workspace (settled 2026-11-28)
Kept as built, as a technical call in the grill of 2026-11-28. The docs site
stays a separate npm package with its own lockfile. A root workspace would
put a manifest copy in the API's Dockerfile and the whole Docusaurus
toolchain in the image's build stage, for no gain in the image. The cost is
a second install (`npm ci --prefix docs-site`).

## Earlier calls

The six calls the first build made were all kept by the owner on 2026-11-04.
Three of them are recorded in [decisions.md](decisions.md) (the app tokens in
one secret, the queue cap, the strict body); the other three live where they
apply: answers kept 10 minutes in [api.md](api.md) and records kept forever
in [architecture.md](architecture.md). The sixth, the backup's context
length, went with the backup on 2026-11-04.

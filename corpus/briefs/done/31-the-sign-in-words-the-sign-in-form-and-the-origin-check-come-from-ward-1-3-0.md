# Task 31: The sign-in words, the sign-in form and the origin check come from Ward 1.3.0

**Depends on:** wzd_auth task 15 (ward-auth 1.3.0).

**Builder:** Sonnet: two vendored copies, the messages module rewritten on the library and the sign-in form on its hook, and the origin check on Ward's.

**Before you start:** run `brief-board guide`.

Filed 2026-12-21 by my-personal-skills' third look at shared code.

## Context

Ward's library 1.3.0 (wzd_auth task 15; its `CHANGELOG.md` entry is the contract) adds three things that the
apps each copied around it:

- `authMessages(appName)` in `ward-auth-react.js`: the sign-in words every app now shares, with the app's name in
  them. It returns `waitText`, `loginMessage`, `wardSignInMessage`, `sessionReasonMessage` and `accountMessage`. The
  owner chose one set for every app on 2026-12-21.
- `useSignInForm({ pending, login, onSignedIn })` in `ward-auth-react.js`: the sign-in form's state and its submit
  (the name trimmed, the first empty field focused and marked, the password cleared and focused after a refusal).
  It renders nothing.
- `sameOrigin(request, publicOrigin)` in `ward-auth.js`: the origin check behind Ward's own routes.

Moving from 1.1.0 also brings 1.2.0. A sign-in cancelled at Ward now comes back as `cancelled` rather than as
`access_denied`, and the shared words say "Sign-in cancelled." for it.

Wicket's side, as of 2026-12-21:

- `server/vendor/ward/` and `web/vendor/ward/` hold ward-auth 1.1.0.
- `web/src/messages.ts` exports `loginMessage`, `wardSignInMessage`, `sessionReasonMessage` and `accountMessage`, imported by `LoginPage.tsx`, `AccountPage.tsx` and `LinkWard.tsx`. Its sentences have drifted from the shared set.
- `web/src/LoginPage.tsx` holds the shared submit; after a sign-in it calls `ward.reset()`.
- `server/src/features/queue/routes.ts` has its own `sameOrigin`, Ward's check written again, for the queue's writes.

## Decisions

All settled. None is open.

- **The copies:** from the wzd_auth checkout, `npm run vendor -- <this repo>/server/vendor/ward`, then the
  same for `web/vendor/ward`. Never edit them; a newer version is vendored over them.
- **`web/src/messages.ts`** becomes `export const { loginMessage, wardSignInMessage, sessionReasonMessage,
  accountMessage } = authMessages("Wicket");`, so no importer changes. `waitText` isn't exported: nothing here imports it.
- **The words users read** change to the shared set where Wicket's differed (the words are wzd_auth task 15's table).
  The app's name stays in them, and `cancelled` gets "Sign-in cancelled.". The shared set uses a straight apostrophe where this copy has a curly one.
- **The sign-in page:** `web/src/LoginPage.tsx` takes its state from
  `useSignInForm({ pending, login, onSignedIn: ward.reset })`, which replaces its `username`, `password` and `missing`
  state, the two refs and `submit`. Its markup and the hints shown for an empty field stay.
- **The origin check:** `server/src/features/queue/routes.ts` drops its own `sameOrigin` and imports Ward's from
  the server's `vendor/ward/ward-auth.js`. What it does with the answer stays. `admin.test.ts` passes unchanged.
- **Tests:** a test that asserts a sentence that changed gets the new sentence, and nothing else in it changes. Every
  other test, e2e included, passes unchanged. `npm run check` runs no e2e, so grep `e2e/` for each sentence that
  changed as well.
- **Nothing else changes:** routes, payloads, markup, styles and every word outside the sign-in and account messages.

## Files you OWN

- `server/vendor/ward/` and `web/vendor/ward/` (generated)
- `web/src/messages.ts`, `web/src/LoginPage.tsx`, `server/src/features/queue/routes.ts`
- test files, only for a sentence that changed
- `corpus/wiki/` lines that name the Ward version or where the sign-in words live, `corpus/log.md`

## Files you must NOT touch

- the vendored copies by hand, other components, the server's routes, other repos

## Steps

1. Vendor ward-auth 1.3.0 into both folders.
2. Rewrite the messages module and the sign-in page, then the origin check, as decided.
3. Update only the test sentences that changed; `npm run check`; then `npm run build`.

## Acceptance

- [ ] `npm run check` exits 0, and `git diff --stat` lists no test file other than those asserting a changed sentence.
- [ ] `server/vendor/ward/README.md` and `web/vendor/ward/README.md` name ward-auth 1.3.0.
- [ ] `web/src/messages.ts` holds no `switch`: its words come from `authMessages`.
- [ ] `grep -n "sec-fetch-site" server/src/features/queue/routes.ts` finds nothing.
- [ ] `npm run build` exits 0.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts wicket all` from the vps-deploy checkout: the server's copy and the web client both change.

## Owner decisions

- 2026-12-21, owner: one set of sign-in words for every app, with the app's name in them; a sign-in cancelled
  at Ward reads "Sign-in cancelled.". The form hook and the origin check are task 15's technical calls.

## Outcome (2026-12-21)

ward-auth 1.3.0 is vendored in `server/vendor/ward/` and `web/vendor/ward/`. `web/src/messages.ts` is one `authMessages("Wicket")` destructuring, `LoginPage.tsx` takes its form from `useSignInForm`, and the queue routes import Ward's `sameOrigin`. One test sentence changed (`LinkWard.test.tsx`: "That isn't your current password."). No e2e folder exists. `npm run check` exits 0 with 230 tests (230 before); `npm run build` exits 0.

**Owner step:** from the vps-deploy checkout, `node cli.ts wicket all`.

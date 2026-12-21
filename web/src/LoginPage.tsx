import { useEffect } from "react";
import { useLogin, useSession, useSignInForm, useWardSignIn } from "../vendor/ward/ward-auth-react.js";
import { appBase } from "./base";
import { buttonClass } from "./components/ui/buttonClass";
import { GATE, GATE_CARD } from "./gate";
import { loginMessage, sessionReasonMessage, wardSignInMessage } from "./messages";

const INPUT =
  "min-h-11 rounded-control border border-line-control bg-surface px-3 text-body font-normal text-ink aria-invalid:border-danger max-[560px]:text-heading";

export function LoginPage() {
  const session = useSession();
  const { login, pending, error } = useLogin();
  const ward = useWardSignIn();
  const { username, password, setUsername, setPassword, missing, usernameRef, passwordRef, submit } = useSignInForm({
    pending,
    login,
    onSignedIn: ward.reset,
  });

  useEffect(() => {
    document.title = "Sign in · Wicket";
  }, []);

  const signedOut = session.status === "signed_out" ? session : null;
  const notice = sessionReasonMessage(signedOut?.reason);

  return (
    <main className={GATE} aria-busy={pending || ward.pending || undefined}>
      <div className={GATE_CARD}>
        <h1 className="text-title tracking-tight">Wicket</h1>
        <p className="text-ink-muted">Sign in to see the queue.</p>
        {notice !== null && (
          <p className="rounded-control bg-banner-bg px-3 py-2 text-banner-text" role="status">
            {notice}
          </p>
        )}

        <form className="flex flex-col gap-3" onSubmit={submit} noValidate aria-label="Sign in">
          <label className="flex flex-col gap-1 font-medium text-ink-muted">
            <span>Username</span>
            <input
              ref={usernameRef}
              className={INPUT}
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              value={username}
              aria-invalid={missing === "username" || undefined}
              onChange={(event) => setUsername(event.target.value)}
            />
            {missing === "username" && <span className="font-normal text-danger">Enter your username.</span>}
          </label>
          <label className="flex flex-col gap-1 font-medium text-ink-muted">
            <span>Password</span>
            <input
              ref={passwordRef}
              className={INPUT}
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              aria-invalid={missing === "password" || undefined}
              onChange={(event) => setPassword(event.target.value)}
            />
            {missing === "password" && <span className="font-normal text-danger">Enter your password.</span>}
          </label>
          {error !== null && (
            <p className="text-danger" role="alert">
              {loginMessage(error)}
            </p>
          )}
          <button type="submit" className={buttonClass("primary")} disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {signedOut?.ward.enabled && (
          <div className="flex flex-col gap-2">
            <p className="text-center text-ink-muted" aria-hidden="true">
              or
            </p>
            <button
              type="button"
              className={buttonClass()}
              disabled={ward.pending}
              onClick={() => void ward.signIn({ returnTo: appBase() })}
            >
              {ward.pending ? "Opening Ward…" : "Sign in with Ward"}
            </button>
          </div>
        )}
        {ward.error !== null && (
          <p className="text-danger" role="alert">
            {wardSignInMessage(ward.error)}{" "}
            <button type="button" className={buttonClass("link")} onClick={ward.reset}>
              Dismiss
            </button>
          </p>
        )}
      </div>
    </main>
  );
}

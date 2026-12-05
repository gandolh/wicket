import { useEffect, type ReactNode } from "react";
import { useSession } from "../vendor/ward/ward-auth-react.js";
import { buttonClass } from "./components/ui/buttonClass";
import { LoginPage } from "./LoginPage";
import { navigate, usePage } from "./route";
import { GATE, GATE_CARD } from "./gate";

export function AuthGate({ children }: { children: ReactNode }) {
  const session = useSession();
  switch (session.status) {
    case "loading":
      return (
        <main className={GATE} aria-busy="true">
          <p className="text-ink-muted">Loading…</p>
        </main>
      );
    case "error":
      return (
        <main className={GATE}>
          <div className={GATE_CARD}>
            <h1 className="text-title tracking-tight">Wicket</h1>
            <p role="alert">Wicket can’t be reached. Check your connection and try again.</p>
            <button type="button" className={buttonClass()} onClick={() => void session.refresh()}>
              Try again
            </button>
          </div>
        </main>
      );
    case "signed_out":
      return <SignedOut />;
    case "signed_in":
      return <SignedIn>{children}</SignedIn>;
  }
}

function SignedOut() {
  const atLogin = usePage() === "login";
  useEffect(() => {
    if (!atLogin) navigate("login", { replace: true });
  }, [atLogin]);
  return <LoginPage />;
}

function SignedIn({ children }: { children: ReactNode }) {
  const atLogin = usePage() === "login";
  useEffect(() => {
    if (atLogin) navigate("queue", { replace: true });
  }, [atLogin]);
  return atLogin ? null : children;
}

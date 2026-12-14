import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { SEEDED_USERS, type Role } from "@ajaia/shared";
import { api, ApiRequestError } from "../lib/api";
import { setSession } from "../lib/session";
import { AppHeader } from "../components/AppHeader";
import { Avatar, Button, RoleBadge } from "../components/ui";
import { useToast } from "../components/Toasts";

const HINTS: Record<string, { text: string; role: Role }> = {
  u_alice: { text: "Owns the Welcome doc", role: "owner" },
  u_bob: { text: "Editor on Welcome", role: "editor" },
  u_carol: { text: "Viewer on Welcome", role: "viewer" },
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  useEffect(() => {
    if (new URLSearchParams(location.search).has("expired")) toast("error", "Please pick a user again.");
  }, [location.search, toast]);

  async function pick(userId: string) {
    setBusy(userId);
    setError(null);
    try {
      const s = await api.signIn(userId);
      setSession(s);
      navigate(from, { replace: true });
    } catch (e) {
      setError(e instanceof ApiRequestError && e.status === 0 ? e.message : "Can't reach the server. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main className="mx-auto box-border flex w-full max-w-[880px] flex-col gap-6 px-8 pb-12 pt-24">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 font-serif text-page-title text-ink">Pick a demo user</h1>
          <p className="m-0 text-muted">This demo has no passwords. Pick a user to see their documents and sharing.</p>
        </div>
        {error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-danger-soft p-6 text-danger-ink">
            <span className="flex items-center gap-3"><AlertTriangle size={20} strokeWidth={1.75} aria-hidden />{error}</span>
            <Button onClick={() => setError(null)}>Retry</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {SEEDED_USERS.map((u) => (
              <button key={u.userId} type="button" onClick={() => pick(u.userId)} disabled={busy !== null}
                className="flex cursor-pointer flex-col items-start gap-3 rounded-md border border-line bg-surface p-6 text-left hover:border-line-strong disabled:cursor-wait">
                <Avatar name={u.name} color={u.color} size="md" />
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold text-ink">{u.name}</span>
                  <span className="text-meta text-muted">{u.email}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <RoleBadge role={HINTS[u.userId].role} />
                  <span className="text-meta text-muted">{HINTS[u.userId].text}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        <p className="m-0 text-meta text-muted">You can switch user at any time from the top bar.</p>
      </main>
    </div>
  );
}

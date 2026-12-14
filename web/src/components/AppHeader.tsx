import { Link, useNavigate } from "react-router-dom";
import { clearSession, getSession } from "../lib/session";
import { Avatar, Button } from "./ui";

export function AppHeader() {
  const session = getSession();
  const navigate = useNavigate();
  return (
    <header className="flex h-header items-center justify-between gap-4 border-b border-line bg-surface px-8">
      <Link to="/" className="inline-flex items-center gap-2 font-serif text-[22px] font-semibold tracking-[-0.01em] text-ink no-underline">
        <span className="size-2 rounded-full bg-accent" aria-hidden />
        Ajaia Docs
      </Link>
      {session && (
        <div className="flex items-center gap-3 text-[14px] font-medium text-ink">
          <Avatar name={session.user.name} color={session.user.color} size="md" />
          <span>{session.user.name}</span>
          <Button variant="ghost" size="sm" onClick={() => { clearSession(); navigate("/login"); }}>Switch user</Button>
        </div>
      )}
    </header>
  );
}

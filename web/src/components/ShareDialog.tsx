import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { SEEDED_USERS, type ShareEntry, type ShareRole, type UserPublic } from "@ajaia/shared";
import { api } from "../lib/api";
import { Avatar, Button, Dialog, IconButton, Skeleton } from "./ui";
import { useToast } from "./Toasts";

const ROLE_NAME: Record<ShareRole, string> = { editor: "Editor", viewer: "Viewer" };

/** Share dialog, owner only (spec/04 M5 - Sharing). */
export function ShareDialog({ docId, title, onClose }: { docId: string; title: string; onClose: () => void }) {
  const [owner, setOwner] = useState<UserPublic | null>(null);
  const [shares, setShares] = useState<ShareEntry[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.shares(docId).then((r) => { setOwner(r.owner); setShares(r.shares); }).catch((e) => setError((e as Error).message));
  }, [docId]);

  async function run(fn: () => Promise<{ shares: ShareEntry[] }>, success: string) {
    setBusy(true);
    setError(null);
    try {
      setShares((await fn()).shares);
      toast("success", success);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    const target = SEEDED_USERS.find((u) => u.email === email.trim().toLowerCase());
    const ok = await run(() => api.share(docId, email, role), `Shared with ${target?.name ?? email.trim()} as ${ROLE_NAME[role]}`);
    if (ok) setEmail("");
  }

  const suggestions = SEEDED_USERS.filter((u) => u.userId !== owner?.userId && !shares?.some((s) => s.user.userId === u.userId));

  return (
    <Dialog title={`Share “${title}”`} onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
      <form onSubmit={add} className="flex flex-col gap-1" noValidate>
        <div className="flex items-end gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="share-email" className="text-label text-ink">Add people by email</label>
            <input id="share-email" type="email" list="share-people" value={email} placeholder="name@ajaia.test" autoComplete="off"
              onChange={(e) => { setEmail(e.target.value); setError(null); }}
              aria-invalid={error ? true : undefined} aria-describedby={error ? "share-msg" : undefined}
              className={`box-border h-control-md w-full rounded-sm border bg-surface px-3 text-[15px] text-ink placeholder:text-muted ${error ? "border-danger" : "border-line-strong"}`} />
            <datalist id="share-people">{suggestions.map((u) => <option key={u.userId} value={u.email}>{u.name}</option>)}</datalist>
          </div>
          <label htmlFor="share-role" className="sr-only">Role</label>
          <select id="share-role" value={role} onChange={(e) => setRole(e.target.value as ShareRole)}
            className="h-control-md w-[120px] rounded-sm border border-line-strong bg-surface px-3 text-[15px] text-ink">
            <option value="editor">Editor</option><option value="viewer">Viewer</option>
          </select>
          <Button type="submit" variant="primary" disabled={!email.trim() || busy}>Add</Button>
        </div>
        {error && <span id="share-msg" className="text-meta text-danger">{error}</span>}
      </form>

      <div className="flex flex-col">
        <span className="text-section-label uppercase text-muted">People with access</span>
        {!shares || !owner ? <div className="py-3"><Skeleton rows={3} /></div> : (
          <>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2">
              <Avatar name={owner.name} color={owner.color} size="md" />
              <div><b className="block font-medium text-ink">{owner.name}</b><small className="block text-meta text-muted">{owner.email} · You</small></div>
              <span className="pr-2 text-meta text-muted">Owner</span>
            </div>
            {shares.length === 0 && <p className="m-0 mt-2 text-meta text-muted">Only you have access.</p>}
            {shares.map((s) => (
              <div key={s.user.userId} className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 py-2">
                <Avatar name={s.user.name} color={s.user.color} size="md" />
                <div><b className="block font-medium text-ink">{s.user.name}</b><small className="block text-meta text-muted">{s.user.email}</small></div>
                <label htmlFor={`role-${s.user.userId}`} className="sr-only">Role for {s.user.name}</label>
                <select id={`role-${s.user.userId}`} value={s.role} disabled={busy}
                  onChange={(e) => {
                    const r = e.target.value as ShareRole;
                    run(() => api.share(docId, s.user.email, r), `${s.user.name} is now ${r === "editor" ? "an Editor" : "a Viewer"}`);
                  }}
                  className="h-control-sm rounded-sm border border-line-strong bg-surface px-2 text-[14px] text-ink">
                  <option value="editor">Editor</option><option value="viewer">Viewer</option>
                </select>
                <IconButton icon={X} label={`Remove ${s.user.name}`} disabled={busy}
                  onClick={() => run(() => api.unshare(docId, s.user.userId), `Removed ${s.user.name}`)} />
              </div>
            ))}
          </>
        )}
      </div>
      <p className="m-0 text-meta text-muted">Viewers can read and see live changes. Editors can also edit the text. Only you can rename, share or delete.</p>
    </Dialog>
  );
}

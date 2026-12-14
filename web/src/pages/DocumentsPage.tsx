import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FileText, MoreHorizontal, Plus, Search, Trash2, Users } from "lucide-react";
import type { DocumentSummary } from "@ajaia/shared";
import { api } from "../lib/api";
import { getSession } from "../lib/session";
import { editedAgo, exactTime } from "../lib/time";
import { AppHeader } from "../components/AppHeader";
import { ImportButton } from "../components/ImportButton";
import { Avatar, Banner, Button, Dialog, EmptyState, IconButton, RoleBadge, Skeleton } from "../components/ui";
import { useToast } from "../components/Toasts";

type Tab = "owned" | "shared";

export function DocumentsPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "shared" ? "shared" : "owned";
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [docs, setDocs] = useState<DocumentSummary[] | null>(null);
  const [counts, setCounts] = useState<{ owned?: number; shared?: number }>({});
  const [error, setError] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<DocumentSummary | null>(null);
  const [creating, setCreating] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const me = getSession()!.user;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setError(false);
    setDocs(null);
    try {
      const [cur, other] = await Promise.all([api.list(tab, debouncedQ || undefined), api.list(tab === "owned" ? "shared" : "owned")]);
      setDocs(cur.documents);
      if (!debouncedQ) setCounts({ [tab]: cur.documents.length, [tab === "owned" ? "shared" : "owned"]: other.documents.length });
    } catch {
      setError(true);
    }
  }, [tab, debouncedQ]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!menuFor) return;
    const close = () => setMenuFor(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuFor]);

  async function createDoc() {
    setCreating(true);
    try {
      const d = await api.create();
      navigate(`/d/${d.docId}`, { state: { selectTitle: true } });
    } catch (e) {
      toast("error", (e as Error).message);
      setCreating(false);
    }
  }

  async function doDelete(d: DocumentSummary) {
    try {
      await api.remove(d.docId);
      setConfirm(null);
      toast("success", "Document deleted");
      load();
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  const tabBtn = (id: Tab, label: string) => (
    <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setParams(id === "shared" ? { tab: "shared" } : {})}
      className={`px-1 py-3 text-[15px] font-medium ${tab === id ? "text-ink shadow-[inset_0_-2px_0_var(--color-accent)]" : "text-muted hover:text-ink"}`}>
      {label}
      {counts[id] !== undefined && <span className="ml-1 font-normal text-muted">{counts[id]}</span>}
    </button>
  );

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main className="mx-auto box-border flex w-full max-w-content flex-col gap-6 p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="m-0 font-serif text-page-title text-ink">Documents</h1>
          <div className="flex flex-col items-end gap-2">
            <div className="flex gap-3">
              <ImportButton />
              <Button variant="primary" icon={Plus} onClick={createDoc} disabled={creating}>New document</Button>
            </div>
            <span id="import-help" className="text-meta text-muted">Supports .txt, .md, .docx, .html — up to 5 MB</span>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div role="tablist" aria-label="Documents" className="flex flex-[1_1_320px] gap-4 border-b border-line">
            {tabBtn("owned", "My documents")}
            {tabBtn("shared", "Shared with me")}
          </div>
          <div className="relative w-[280px]">
            <label htmlFor="q" className="sr-only">Search by title</label>
            <Search size={16} strokeWidth={1.75} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title" maxLength={100}
              className="box-border h-control-md w-full rounded-sm border border-line-strong bg-surface pl-[34px] pr-3 text-[15px] text-ink placeholder:text-muted" />
          </div>
        </div>

        {error ? (
          <Banner tone="danger" action={<Button size="sm" onClick={load}>Retry</Button>}>Couldn't load documents.</Banner>
        ) : docs === null ? (
          <div className="rounded-md border border-line bg-surface p-6"><Skeleton /></div>
        ) : docs.length === 0 ? (
          <div className="rounded-md border border-line bg-surface">
            {debouncedQ ? (
              <EmptyState icon={Search} title={`No documents match “${debouncedQ}”`} text="Try a shorter word, or check the other tab." />
            ) : tab === "owned" ? (
              <EmptyState icon={FileText} title="No documents yet" text="Create one or import a file."
                actions={<><ImportButton /><Button variant="primary" icon={Plus} onClick={createDoc}>New document</Button></>} />
            ) : (
              <EmptyState icon={Users} title="Nothing shared with you yet" text="When someone shares a document with you, it shows up here." />
            )}
          </div>
        ) : (
          <div role="table" aria-label="Documents" className="rounded-md border border-line bg-surface">
            <div role="row" className="grid h-10 grid-cols-[minmax(0,1fr)_200px_96px_150px_40px] items-center gap-4 border-b border-line px-4 text-section-label uppercase text-muted">
              <span role="columnheader">Title</span><span role="columnheader">Owner</span><span role="columnheader">Your role</span>
              <span role="columnheader">Last edited</span><span role="columnheader" className="sr-only">Actions</span>
            </div>
            {docs.map((d) => (
              <div key={d.docId} role="row" className="grid min-h-14 grid-cols-[minmax(0,1fr)_200px_96px_150px_40px] items-center gap-4 border-b border-line px-4 last:border-b-0 hover:bg-surface-muted">
                <div role="cell" className="min-w-0">
                  <Link to={`/d/${d.docId}`} className="flex min-w-0 items-center gap-3 font-medium text-ink no-underline">
                    <FileText size={18} strokeWidth={1.75} className="flex-none text-muted" aria-hidden />
                    <span className="truncate">{d.title}</span>
                  </Link>
                </div>
                <div role="cell" className="flex min-w-0 items-center gap-2 text-[14px]">
                  <Avatar name={d.owner.name} color={d.owner.color} />
                  <span className="truncate">{d.owner.userId === me.userId ? "You" : d.owner.name}</span>
                </div>
                <div role="cell"><RoleBadge role={d.myRole} /></div>
                <div role="cell" className="text-meta text-muted" title={exactTime(d.updatedAt)}>{editedAgo(d.updatedAt)}</div>
                <div role="cell" className="relative">
                  {d.myRole === "owner" && (
                    <>
                      <IconButton icon={MoreHorizontal} label={`More actions for ${d.title}`} aria-haspopup="menu" aria-expanded={menuFor === d.docId}
                        onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === d.docId ? null : d.docId); }} />
                      {menuFor === d.docId && (
                        <div role="menu" className="absolute right-0 top-9 z-10 min-w-40 rounded-md border border-line bg-surface p-1 shadow-pop">
                          <button role="menuitem" type="button" className="flex h-control-md w-full items-center gap-2 rounded-sm px-3 text-left text-ink hover:bg-surface-muted" onClick={() => navigate(`/d/${d.docId}`)}>
                            <FileText size={16} strokeWidth={1.75} aria-hidden />Open
                          </button>
                          <button role="menuitem" type="button" className="flex h-control-md w-full items-center gap-2 rounded-sm px-3 text-left text-danger hover:bg-surface-muted" onClick={() => setConfirm(d)}>
                            <Trash2 size={16} strokeWidth={1.75} aria-hidden />Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {confirm && (
        <Dialog title={`Delete “${confirm.title}”?`} onClose={() => setConfirm(null)}
          footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" onClick={() => doDelete(confirm)}>Delete</Button></>}>
          <p className="m-0">This can't be undone. People you shared it with lose access.</p>
        </Dialog>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import { Placeholder } from "@tiptap/extensions";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import { ChevronLeft, Lock, Share2 } from "lucide-react";
import { can, editorExtensions, type DocumentDetail, type Role, type TipTapJSON } from "@ajaia/shared";
import { api, ApiRequestError, WS_URL } from "../lib/api";
import { getSession } from "../lib/session";
import { userHex } from "../lib/userColors";
import { useLiveDoc, type LiveUser } from "../live/useLiveDoc";
import { AppHeader } from "../components/AppHeader";
import { Toolbar } from "../components/Toolbar";
import { ShareDialog } from "../components/ShareDialog";
import { Banner, Button, EmptyState, LiveStatus, PresenceBar, RoleBadge, SaveStatus, Skeleton, type LiveState, type PresencePerson, type SaveState } from "../components/ui";
import { useToast } from "../components/Toasts";

export function EditorPage() {
  const { docId = "" } = useParams();
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(() => {
    setLoadError(false);
    api.get(docId).then(setDoc).catch((e) => (e instanceof ApiRequestError && e.status === 404 ? setMissing(true) : setLoadError(true)));
  }, [docId]);
  useEffect(load, [load]);

  if (missing) return <Gone title="Document not found" text="Document not found or you don't have access." />;
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      {loadError ? (
        <div className="mx-auto w-full max-w-paper p-8"><Banner tone="danger" action={<Button size="sm" onClick={load}>Retry</Button>}>Couldn't load this document.</Banner></div>
      ) : !doc ? (
        <div className="mx-auto w-full max-w-paper p-8"><div className="rounded-md border border-line bg-surface p-12"><Skeleton rows={6} /></div></div>
      ) : WS_URL ? (
        <LiveEditor key={doc.docId} doc={doc} />
      ) : (
        <HttpEditor key={doc.docId} doc={doc} />
      )}
    </div>
  );
}

function Gone({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main className="flex justify-center px-8 py-24">
        <EmptyState icon={Lock} title={title} text={text} actions={<Link to="/" className="inline-flex h-control-md items-center rounded-sm border border-line-strong bg-surface px-4 font-medium text-ink no-underline hover:bg-surface-muted">Back to documents</Link>} />
      </main>
    </div>
  );
}

/** Title bar (spec/08 Layout patterns → Editor). */
function TitleBar({ doc, role, save, live, people, onShare }: {
  doc: DocumentDetail; role: Role; save?: SaveState | null; live?: LiveState; people?: PresencePerson[];
  /** Gets the current (possibly renamed) title, so the Share dialog never shows a stale one. */
  onShare: (currentTitle: string) => void;
}) {
  const [title, setTitle] = useState(doc.title);
  const saved = useRef(doc.title);
  const toast = useToast();
  const location = useLocation();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if ((location.state as { selectTitle?: boolean } | null)?.selectTitle) input.current?.select();
  }, [location.state]);

  async function commit() {
    const t = title.trim();
    if (t === saved.current) return setTitle(t);
    if (!t) {
      toast("error", "Title can't be empty");
      return setTitle(saved.current);
    }
    try {
      const r = await api.rename(doc.docId, t);
      saved.current = r.title;
      setTitle(r.title);
    } catch (e) {
      toast("error", (e as Error).message);
      setTitle(saved.current);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-surface px-8 py-3">
      <Link to="/" aria-label="Back to documents" title="Back to documents" className="inline-grid size-control-sm place-items-center rounded-sm text-body hover:bg-surface-muted hover:text-ink">
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
      </Link>
      <div className="flex min-w-0 flex-[1_1_320px] flex-col">
        {can(role, "rename") ? (
          <>
            <label htmlFor="doc-title" className="sr-only">Document title</label>
            <input id="doc-title" ref={input} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={commit}
              onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setTitle(saved.current); } }}
              className="-ml-1 min-w-0 rounded-sm border border-transparent bg-transparent px-1 font-serif text-doc-title text-ink hover:border-line-strong" />
          </>
        ) : (
          <h1 className="m-0 truncate font-serif text-doc-title text-ink">{title}</h1>
        )}
        {role !== "owner" && <span className="text-meta text-muted">Owned by {doc.owner.name}</span>}
      </div>
      <RoleBadge role={role} />
      {save && <SaveStatus state={save} onReload={() => window.location.reload()} />}
      {live && <LiveStatus state={live} />}
      {people && people.length > 0 && <PresenceBar people={people} />}
      {can(role, "share") && <Button variant="primary" icon={Share2} onClick={() => onShare(saved.current)}>Share</Button>}
    </div>
  );
}

function Paper({ editor, above }: { editor: Editor | null; above?: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col gap-4 px-8 pb-12 pt-8">
      {above && <div className="mx-auto w-full max-w-paper">{above}</div>}
      <article aria-label="Document text" className="mx-auto box-border min-h-[480px] w-full max-w-paper rounded-md border border-line bg-surface p-12">
        <EditorContent editor={editor} />
      </article>
    </main>
  );
}

function ToolbarStrip({ editor, disabled, onLinkError }: { editor: Editor | null; disabled?: boolean; onLinkError: (m: string) => void }) {
  if (!editor) return null;
  return (
    <div className="flex justify-center border-b border-line bg-surface px-8 py-2">
      <Toolbar editor={editor} disabled={disabled} onLinkError={onLinkError} />
    </div>
  );
}

/** HTTP mode: autosave 1 s after typing stops, one save in flight, retries, 409 = changed elsewhere (spec/04 M2). */
function HttpEditor({ doc }: { doc: DocumentDetail }) {
  const role = doc.myRole;
  const editable = can(role, "edit");
  const [save, setSave] = useState<SaveState>("saved");
  const [sharing, setSharing] = useState<string | null>(null);
  const toast = useToast();
  const st = useRef({ version: doc.version, dirty: false, inFlight: false, timer: 0 as unknown as ReturnType<typeof setTimeout>, retry: 0, conflict: false });

  const editor = useEditor({
    extensions: [...editorExtensions(), Placeholder.configure({ placeholder: "Start typing…" })],
    content: doc.content as JSONContent,
    editable,
    onUpdate: () => {
      st.current.dirty = true;
      clearTimeout(st.current.timer);
      st.current.timer = setTimeout(flush, 1000);
    },
  });

  const flush = useCallback(async () => {
    const s = st.current;
    if (!editor || s.inFlight || !s.dirty || s.conflict) return;
    s.inFlight = true;
    s.dirty = false;
    setSave("saving");
    try {
      const r = await api.save(doc.docId, editor.getJSON() as TipTapJSON, s.version);
      s.version = r.version;
      s.retry = 0;
      setSave("saved");
    } catch (e) {
      s.dirty = true;
      if (e instanceof ApiRequestError && e.status === 409) {
        s.conflict = true;
        editor.setEditable(false);
        setSave("conflict");
      } else if (e instanceof ApiRequestError && (e.status === 413 || e.status === 400 || e.status === 403)) {
        toast("error", e.message);
        setSave("failed-final");
      } else if (s.retry < 3) {
        setSave("failed");
        s.timer = setTimeout(flush, 2000 * 2 ** s.retry++);
      } else {
        setSave("failed-final");
      }
    } finally {
      s.inFlight = false;
      if (s.dirty && !s.conflict && s.retry === 0) s.timer = setTimeout(flush, 300);
    }
  }, [editor, doc.docId, toast]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (st.current.dirty || st.current.inFlight) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(st.current.timer);
    };
  }, []);

  const retryNow = () => {
    st.current.retry = 0;
    flush();
  };

  return (
    <>
      <TitleBar doc={doc} role={role} save={editable ? save : null} onShare={setSharing} />
      {editable && <ToolbarStrip editor={editor} disabled={save === "conflict"} onLinkError={(m) => toast("error", m)} />}
      <Paper editor={editor} above={
        save === "conflict" ? (
          <Banner tone="warning" action={<Button size="sm" onClick={() => window.location.reload()}>Reload</Button>}>This document was changed somewhere else. Reload to get the latest version.</Banner>
        ) : save === "failed-final" ? (
          <Banner tone="danger" action={<Button size="sm" onClick={retryNow}>Retry</Button>}>Your latest changes are not saved yet.</Banner>
        ) : !editable ? (
          <Banner tone="neutral">View only.</Banner>
        ) : undefined
      } />
      {sharing !== null && <ShareDialog docId={doc.docId} title={sharing} onClose={() => setSharing(null)} />}
    </>
  );
}

/** Live mode: Yjs over WebSocket, presence avatars and named cursors (spec/04 M6). */
function LiveEditor({ doc }: { doc: DocumentDetail }) {
  const session = getSession()!;
  const role = doc.myRole;
  const toast = useToast();
  const [sharing, setSharing] = useState<string | null>(null);
  const me = useMemo<LiveUser>(
    () => ({ userId: session.user.userId, name: session.user.name, colorKey: session.user.color, color: userHex(session.user.color), role }),
    [session.user, role],
  );
  const { live, status, ready, removed, notFound, people } = useLiveDoc(doc.docId, me);
  const canEdit = can(role, "liveEdit");

  // The collaborative editor is created only after the server state is in the Y.Doc, so it never
  // writes its own empty starting paragraph into the shared document.
  const editor = useEditor(
    live && ready
      ? {
          extensions: [
            ...editorExtensions({ collaborative: true }),
            Placeholder.configure({ placeholder: "Start typing…" }),
            Collaboration.configure({ document: live.ydoc, field: "default" }),
            CollaborationCaret.configure({
              provider: { awareness: live.awareness },
              user: me,
              render: (u: { name: string; color: string }) => {
                const caret = document.createElement("span");
                caret.className = "collaboration-carets__caret";
                caret.style.borderColor = u.color;
                const label = document.createElement("span");
                label.className = "collaboration-carets__label";
                label.style.backgroundColor = u.color;
                label.textContent = u.name;
                caret.appendChild(label);
                return caret;
              },
            }),
          ],
          editable: false,
        }
      : { extensions: editorExtensions(), editable: false },
    [live, ready],
  );

  const writable = canEdit && ready && status !== "offline";
  useEffect(() => {
    editor?.setEditable(writable);
  }, [editor, writable]);

  if (notFound) return <GoneInline title="Document not found" text="Document not found or you don't have access." />;
  if (removed) return <GoneInline title="Access removed" text="Your access to this document was removed." />;

  return (
    <>
      <TitleBar doc={doc} role={role} save={canEdit && ready ? "saved" : null} live={status} people={people} onShare={setSharing} />
      {canEdit && <ToolbarStrip editor={editor} disabled={!writable} onLinkError={(m) => toast("error", m)} />}
      {!ready ? (
        <main className="flex flex-1 flex-col px-8 pb-12 pt-8">
          <div className="mx-auto box-border w-full max-w-paper rounded-md border border-line bg-surface p-12"><Skeleton rows={7} /></div>
        </main>
      ) : (
        <Paper editor={editor} above={
          status === "offline" ? <Banner tone="danger">You're offline. Changes can't be saved until you reconnect.</Banner>
          : !canEdit ? <Banner tone="neutral">View only — you'll see changes live.</Banner>
          : undefined
        } />
      )}
      {sharing !== null && <ShareDialog docId={doc.docId} title={sharing} onClose={() => setSharing(null)} />}
    </>
  );
}

function GoneInline({ title, text }: { title: string; text: string }) {
  return (
    <main className="flex justify-center px-8 py-24">
      <EmptyState icon={Lock} title={title} text={text} actions={<Link to="/" className="inline-flex h-control-md items-center rounded-sm border border-line-strong bg-surface px-4 font-medium text-ink no-underline hover:bg-surface-muted">Back to documents</Link>} />
    </main>
  );
}

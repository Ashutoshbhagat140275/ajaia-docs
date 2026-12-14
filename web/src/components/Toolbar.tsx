import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { AlignCenter, AlignLeft, AlignRight, Code, Link as LinkIcon, List, ListOrdered, Redo2, Undo2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { isSafeHref } from "@ajaia/shared";

function TB({ label, keys, active, disabled, onClick, icon: Icon, children }: {
  label: string; keys?: string; active?: boolean; disabled?: boolean; onClick: () => void; icon?: LucideIcon; children?: ReactNode;
}) {
  return (
    <button type="button" aria-label={label} title={keys ? `${label} (${keys})` : label} aria-pressed={active ?? false} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={`inline-grid h-control-sm min-w-control-sm place-items-center rounded-sm px-1.5 text-[14px] font-medium disabled:cursor-not-allowed disabled:opacity-45 ${
        active ? "bg-surface-muted text-ink shadow-[inset_0_-2px_0_var(--color-accent)]" : "text-body hover:bg-surface-muted hover:text-ink"}`}>
      {Icon ? <Icon size={18} strokeWidth={1.75} aria-hidden /> : children}
    </button>
  );
}
const Sep = () => <span className="mx-1 h-5 w-px bg-line" aria-hidden />;

/** EditorToolbar (spec/08 M2 - Documents). */
export function Toolbar({ editor, disabled, onLinkError }: { editor: Editor; disabled?: boolean; onLinkError: (msg: string) => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      code: e.isActive("code"), bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), codeBlock: e.isActive("codeBlock"),
      link: e.isActive("link"), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }),
      h: [1, 2, 3].find((l) => e.isActive("heading", { level: l })) ?? 0,
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();

  function setLink() {
    const prev = editor.getAttributes("link").href as string | undefined;
    const input = window.prompt("Link URL (leave empty to remove)", prev ?? "https://");
    if (input === null) return;
    const url = input.trim();
    if (!url || url === "https://") return void c().extendMarkRange("link").unsetLink().run();
    const href = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
    if (!isSafeHref(href)) return onLinkError("Only http, https and mailto links are allowed.");
    c().extendMarkRange("link").setLink({ href }).run();
  }

  const d = disabled;
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center justify-center gap-0.5">
      <TB label="Undo" keys="Ctrl+Z" icon={Undo2} disabled={d || !s.canUndo} onClick={() => c().undo().run()} />
      <TB label="Redo" keys="Ctrl+Y" icon={Redo2} disabled={d || !s.canRedo} onClick={() => c().redo().run()} />
      <Sep />
      <label htmlFor="tb-style" className="sr-only">Text style</label>
      <select id="tb-style" disabled={d} value={s.h} onChange={(e) => {
          const l = Number(e.target.value) as 0 | 1 | 2 | 3;
          if (l === 0) c().setParagraph().run();
          else c().setHeading({ level: l }).run();
        }}
        className="h-control-sm cursor-pointer rounded-sm bg-transparent px-2 text-[14px] font-medium text-ink hover:bg-surface-muted">
        <option value={0}>Normal text</option><option value={1}>Heading 1</option><option value={2}>Heading 2</option><option value={3}>Heading 3</option>
      </select>
      <Sep />
      <TB label="Bold" keys="Ctrl+B" active={s.bold} disabled={d} onClick={() => c().toggleBold().run()}><b>B</b></TB>
      <TB label="Italic" keys="Ctrl+I" active={s.italic} disabled={d} onClick={() => c().toggleItalic().run()}><i className="font-serif text-[16px]">I</i></TB>
      <TB label="Underline" keys="Ctrl+U" active={s.underline} disabled={d} onClick={() => c().toggleUnderline().run()}><u>U</u></TB>
      <TB label="Strikethrough" active={s.strike} disabled={d} onClick={() => c().toggleStrike().run()}><s>S</s></TB>
      <TB label="Inline code" active={s.code} disabled={d} onClick={() => c().toggleCode().run()}><span className="font-mono text-[13px]">&lt;/&gt;</span></TB>
      <Sep />
      <TB label="Bulleted list" icon={List} active={s.bullet} disabled={d} onClick={() => c().toggleBulletList().run()} />
      <TB label="Numbered list" icon={ListOrdered} active={s.ordered} disabled={d} onClick={() => c().toggleOrderedList().run()} />
      <TB label="Code block" icon={Code} active={s.codeBlock} disabled={d} onClick={() => c().toggleCodeBlock().run()} />
      <Sep />
      <TB label="Link" icon={LinkIcon} active={s.link} disabled={d} onClick={setLink} />
      <Sep />
      <TB label="Align left" icon={AlignLeft} active={!s.center && !s.right} disabled={d} onClick={() => c().setTextAlign("left").run()} />
      <TB label="Align center" icon={AlignCenter} active={s.center} disabled={d} onClick={() => c().setTextAlign("center").run()} />
      <TB label="Align right" icon={AlignRight} active={s.right} disabled={d} onClick={() => c().setTextAlign("right").run()} />
    </div>
  );
}

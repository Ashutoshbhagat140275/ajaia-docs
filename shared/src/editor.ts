import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import type { Extensions } from "@tiptap/core";

export const MAX_CONTENT_BYTES = 350_000;
export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_LINK_PROTOCOLS = ["http:", "https:", "mailto:"] as const;

export interface EditorOptions {
  /** Turn off StarterKit's own undo history (Yjs brings its own in live mode). */
  collaborative?: boolean;
}

/** The editor "schema": every node and mark a stored document may contain (spec/02 Document content format). */
export function editorExtensions(opts: EditorOptions = {}): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: {
        openOnClick: false,
        autolink: true,
        protocols: ["http", "https", "mailto"],
        isAllowedUri: (url: string) => isSafeHref(url),
      },
      ...(opts.collaborative ? { undoRedo: false } : {}),
    }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
  ];
}

export function isSafeHref(href: unknown): boolean {
  if (typeof href !== "string" || href.trim() === "") return false;
  try {
    const u = new URL(href.trim());
    return (ALLOWED_LINK_PROTOCOLS as readonly string[]).includes(u.protocol);
  } catch {
    return false;
  }
}

export const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] } as const;

import DOMPurify from "dompurify";
import { marked } from "marked";
import mammoth from "mammoth";
import { generateJSON } from "@tiptap/html";
import { editorExtensions, MAX_IMPORT_FILE_BYTES, type TipTapJSON } from "@ajaia/shared";

import { ImportError } from "./errors";
export { ACCEPTED, ImportError } from "./errors";
export type SourceType = "txt" | "md" | "docx" | "html";

export function sourceTypeOf(name: string): SourceType | null {
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if (ext === "txt" || ext === "md" || ext === "docx" || ext === "html") return ext;
  if (ext === "htm" || ext === "markdown") return ext === "htm" ? "html" : "md";
  return null;
}

function readFile(file: File, as: "text" | "buffer"): Promise<string | ArrayBuffer> {
  if (as === "text" && typeof file.text === "function") return file.text();
  if (as === "buffer" && typeof file.arrayBuffer === "function") return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string | ArrayBuffer);
    r.onerror = () => reject(r.error);
    if (as === "text") r.readAsText(file);
    else r.readAsArrayBuffer(file);
  });
}

const escapeHtml =(s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function txtToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
}

/** Step 1: read the file as HTML (spec/04 M4 - File import). */
export async function fileToHtml(file: File): Promise<{ html: string; type: SourceType }> {
  const type = sourceTypeOf(file.name);
  if (!type) throw new ImportError("Only .txt, .md, .docx and .html files are supported.");
  if (file.size > MAX_IMPORT_FILE_BYTES) throw new ImportError("This file is larger than 5 MB.");
  if (file.size === 0) throw new ImportError("This file has no text we can import.");
  if (type === "docx") {
    try {
      const { value } = await mammoth.convertToHtml({ arrayBuffer: (await readFile(file, "buffer")) as ArrayBuffer });
      return { html: value, type };
    } catch {
      throw new ImportError("We couldn't read this Word file. Try saving it again or export as .txt.");
    }
  }
  const text = (await readFile(file, "text")) as string;
  if (type === "txt") return { html: txtToHtml(text), type };
  if (type === "md") return { html: await marked.parse(text, { gfm: true }), type };
  return { html: text, type };
}

/** Step 2: clean the HTML (no scripts, styles, images, event handlers) and turn it into editor JSON. */
export function htmlToDoc(html: string): TipTapJSON {
  const clean = DOMPurify.sanitize(html, {
    FORBID_TAGS: ["img", "style", "script", "iframe", "object", "embed", "form", "input", "svg", "math"],
    FORBID_ATTR: ["style"],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
  });
  const json = generateJSON(clean, editorExtensions()) as TipTapJSON;
  if (!hasText(json)) throw new ImportError("This file has no text we can import.");
  return json;
}

function hasText(node: unknown): boolean {
  const n = node as { text?: string; content?: unknown[] };
  if (typeof n.text === "string" && n.text.trim()) return true;
  return Array.isArray(n.content) && n.content.some(hasText);
}

export const titleFromFileName = (name: string) => name.replace(/\.[^.]+$/, "").trim().slice(0, 200) || "Imported document";

export async function convertFile(file: File) {
  const { html, type } = await fileToHtml(file);
  return { title: titleFromFileName(file.name), content: htmlToDoc(html), sourceType: type };
}

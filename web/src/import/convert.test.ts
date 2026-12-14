import { describe, expect, it } from "vitest";
import { convertFile, htmlToDoc, ImportError, sourceTypeOf, titleFromFileName } from "./convert";

const file = (name: string, text: string, type = "text/plain") => new File([text], name, { type });
const types = (doc: unknown): string[] => {
  const out: string[] = [];
  const walk = (n: { type?: string; marks?: { type: string }[]; content?: unknown[] }) => {
    if (n.type) out.push(n.type);
    n.marks?.forEach((m) => out.push(`mark:${m.type}`));
    n.content?.forEach((c) => walk(c as never));
  };
  walk(doc as never);
  return out;
};

describe("file import conversion", () => {
  it("turns markdown headings, bold and lists into real formatting", async () => {
    const r = await convertFile(file("plan.md", "# Plan\n\nSome **bold** text.\n\n- one\n- two\n\n1. first\n"));
    expect(r.title).toBe("plan");
    expect(r.sourceType).toBe("md");
    const t = types(r.content);
    expect(t).toContain("heading");
    expect(t).toContain("mark:bold");
    expect(t).toContain("bulletList");
    expect(t).toContain("orderedList");
  });

  it("turns each line of a .txt file into a paragraph and escapes markup", async () => {
    const r = await convertFile(file("notes.txt", "line one\n<b>not bold</b>"));
    const paras = (r.content.content ?? []) as { type: string; content?: { text: string; marks?: unknown[] }[] }[];
    expect(paras.filter((p) => p.type === "paragraph")).toHaveLength(2);
    expect(paras[1].content?.[0].text).toBe("<b>not bold</b>");
    expect(paras[1].content?.[0].marks).toBeUndefined();
  });

  it("removes scripts, event handlers, images and javascript: links from HTML", () => {
    const doc = htmlToDoc(
      `<h2>Hi</h2><script>alert(1)</script><img src=x onerror="alert(1)"><p onclick="x()">Text <a href="javascript:alert(1)">bad</a> <a href="https://ajaia.test">good</a></p>`,
    );
    const s = JSON.stringify(doc);
    expect(s).not.toMatch(/script|onerror|onclick|javascript:|image/);
    expect(s).toContain("https://ajaia.test");
    expect(s).toContain("Hi");
  });

  it("rejects unsupported types, empty files and files with no text", async () => {
    await expect(convertFile(file("a.pdf", "x"))).rejects.toThrow("Only .txt, .md, .docx and .html files are supported.");
    await expect(convertFile(file("a.txt", ""))).rejects.toThrow(ImportError);
    await expect(convertFile(file("a.html", "<img src=x>"))).rejects.toThrow("no text");
  });

  it("rejects files over 5 MB", async () => {
    await expect(convertFile(file("big.txt", "a".repeat(5 * 1024 * 1024 + 1)))).rejects.toThrow("larger than 5 MB");
  });

  it("names documents after the file", () => {
    expect(titleFromFileName("Q1 plan.docx")).toBe("Q1 plan");
    expect(sourceTypeOf("README.MD")).toBe("md");
    expect(sourceTypeOf("x.exe")).toBeNull();
  });
});

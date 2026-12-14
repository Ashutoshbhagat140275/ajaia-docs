/** Seed documents and shares (spec/02 Seeded users → Seed data). Fixed ids so re-running creates no duplicates. */
const p = (...content: unknown[]) => ({ type: "paragraph", content });
const t = (text: string, marks?: { type: string; attrs?: Record<string, unknown> }[]) => ({ type: "text", text, ...(marks ? { marks } : {}) });
const h = (level: number, text: string) => ({ type: "heading", attrs: { level, textAlign: null }, content: [t(text)] });
const li = (...content: unknown[]) => ({ type: "listItem", content: [p(...content)] });

export const WELCOME_CONTENT = {
  type: "doc",
  content: [
    h(1, "Getting started"),
    p(
      t("Ajaia Docs is a small editor for shared writing. Use the toolbar for "),
      t("bold", [{ type: "bold" }]),
      t(", "),
      t("italic", [{ type: "italic" }]),
      t(", "),
      t("underline", [{ type: "underline" }]),
      t(", headings and lists. Everything saves on its own."),
    ),
    h(2, "Share with your team"),
    p(t("Open "), t("Share", [{ type: "bold" }]), t(" and add a teammate as an Editor or a Viewer. Editors can change the text; viewers watch the changes arrive live.")),
    {
      type: "bulletList",
      content: [
        li(t("Import a .docx, .md, .txt or .html file as a new document.")),
        li(t("Find any document from the list with the title search.")),
        li(t("Switch user from the top bar to see sharing from the other side.")),
      ],
    },
  ],
};

export const BOB_NOTES_CONTENT = {
  type: "doc",
  content: [h(1, "Meeting notes"), p(t("Only Bob can see this document. It is not shared with anyone."))],
};

export const SEED_DOCS = [
  { docId: "doc_welcome", ownerId: "u_alice", title: "Welcome to Ajaia Docs", content: WELCOME_CONTENT },
  { docId: "doc_bob_notes", ownerId: "u_bob", title: "Bob's meeting notes", content: BOB_NOTES_CONTENT },
];

export const SEED_SHARES = [
  { docId: "doc_welcome", userId: "u_bob", role: "editor" as const, grantedBy: "u_alice" },
  { docId: "doc_welcome", userId: "u_carol", role: "viewer" as const, grantedBy: "u_alice" },
];

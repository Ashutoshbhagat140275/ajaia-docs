import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { makeClient, startTestDb } from "./helpers";

let db: Awaited<ReturnType<typeof startTestDb>>;
let c: Awaited<ReturnType<typeof makeClient>>;
beforeAll(async () => {
  db = await startTestDb();
  c = await makeClient();
});
afterAll(() => db.close());

const good = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Plan" }] },
    { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "one", marks: [{ type: "bold" }] }] }] }] },
  ],
};

describe("POST /api/documents/import", () => {
  it("creates a new doc owned by the caller with formatting kept", async () => {
    const r = await c.as("u_bob").post("/api/documents/import", { title: "notes", content: good, sourceType: "md" });
    expect(r.status).toBe(201);
    expect(r.body.owner.userId).toBe("u_bob");
    expect(r.body.title).toBe("notes");
    expect(JSON.stringify(r.body.content)).toContain('"bold"');
  });

  it("falls back to a default title", async () => {
    const r = await c.as("u_bob").post("/api/documents/import", { title: "  ", content: good, sourceType: "txt" });
    expect(r.body.title).toBe("Imported document");
  });

  it("rejects node types the editor does not have (e.g. script, image)", async () => {
    const bad = { type: "doc", content: [{ type: "image", attrs: { src: "x", onerror: "alert(1)" } }] };
    const r = await c.as("u_bob").post("/api/documents/import", { title: "x", content: bad, sourceType: "html" });
    expect(r.status).toBe(400);
    expect(r.body.error.message).toMatch(/can't import/);
  });

  it("rejects javascript: links", async () => {
    const bad = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }],
    };
    expect((await c.as("u_bob").post("/api/documents/import", { title: "x", content: bad, sourceType: "html" })).status).toBe(400);
  });

  it("rejects content that is too large after conversion", async () => {
    const big = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a".repeat(360_000) }] }] };
    const r = await c.as("u_bob").post("/api/documents/import", { title: "x", content: big, sourceType: "txt" });
    expect(r.status).toBe(413);
  });

  it("rejects an unknown source type and requests without a token", async () => {
    expect((await c.as("u_bob").post("/api/documents/import", { title: "x", content: good, sourceType: "pdf" })).status).toBe(400);
    expect((await request(c.app).post("/api/documents/import").send({ title: "x", content: good, sourceType: "md" })).status).toBe(401);
  });
});

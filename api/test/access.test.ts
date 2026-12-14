import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { docWith, makeClient, startTestDb } from "./helpers";

let db: Awaited<ReturnType<typeof startTestDb>>;
let c: Awaited<ReturnType<typeof makeClient>>;
beforeAll(async () => {
  db = await startTestDb();
  c = await makeClient();
});
afterAll(() => db.close());

/** Alice owns a doc shared with Bob (editor) and Carol (viewer). */
let docId: string;
beforeEach(async () => {
  const r = await c.as("u_alice").post("/api/documents", { title: "Plan" });
  expect(r.status).toBe(201);
  docId = r.body.docId;
  expect((await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "bob@ajaia.test", role: "editor" })).status).toBe(200);
  expect((await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "carol@ajaia.test", role: "viewer" })).status).toBe(200);
});

describe("auth", () => {
  it("rejects requests without a valid token", async () => {
    const r = await (await import("supertest")).default(c.app).get("/api/documents?scope=owned");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
  it("rejects an unknown user at sign-in", async () => {
    const r = await (await import("supertest")).default(c.app).post("/api/session").send({ userId: "u_mallory" });
    expect(r.status).toBe(400);
  });
});

describe("access matrix: owner / editor / viewer", () => {
  it("everyone with a role can read, with their role reported", async () => {
    expect((await c.as("u_alice").get(`/api/documents/${docId}`)).body.myRole).toBe("owner");
    expect((await c.as("u_bob").get(`/api/documents/${docId}`)).body.myRole).toBe("editor");
    expect((await c.as("u_carol").get(`/api/documents/${docId}`)).body.myRole).toBe("viewer");
  });

  it("owner and editor can save content; viewer cannot", async () => {
    const r1 = await c.as("u_alice").patch(`/api/documents/${docId}`, { content: docWith("by alice"), baseVersion: 1 });
    expect(r1.status).toBe(200);
    expect(r1.body.version).toBe(2);
    const r2 = await c.as("u_bob").patch(`/api/documents/${docId}`, { content: docWith("by bob"), baseVersion: 2 });
    expect(r2.status).toBe(200);
    const r3 = await c.as("u_carol").patch(`/api/documents/${docId}`, { content: docWith("by carol"), baseVersion: 3 });
    expect(r3.status).toBe(403);
    const doc = await c.as("u_carol").get(`/api/documents/${docId}`);
    expect(JSON.stringify(doc.body.content)).toContain("by bob");
  });

  it("only the owner can rename", async () => {
    expect((await c.as("u_bob").patch(`/api/documents/${docId}`, { title: "Hijack" })).status).toBe(403);
    expect((await c.as("u_carol").patch(`/api/documents/${docId}`, { title: "Hijack" })).status).toBe(403);
    const r = await c.as("u_alice").patch(`/api/documents/${docId}`, { title: "  Renamed  " });
    expect(r.status).toBe(200);
    expect(r.body.title).toBe("Renamed");
  });

  it("only the owner can see or change sharing", async () => {
    expect((await c.as("u_bob").get(`/api/documents/${docId}/shares`)).status).toBe(403);
    expect((await c.as("u_bob").put(`/api/documents/${docId}/shares`, { email: "carol@ajaia.test", role: "editor" })).status).toBe(403);
    expect((await c.as("u_carol").del(`/api/documents/${docId}/shares/u_bob`)).status).toBe(403);
    const r = await c.as("u_alice").get(`/api/documents/${docId}/shares`);
    expect(r.body.shares.map((s: { user: { userId: string }; role: string }) => [s.user.userId, s.role])).toEqual([
      ["u_bob", "editor"],
      ["u_carol", "viewer"],
    ]);
  });

  it("only the owner can delete", async () => {
    expect((await c.as("u_bob").del(`/api/documents/${docId}`)).status).toBe(403);
    expect((await c.as("u_carol").del(`/api/documents/${docId}`)).status).toBe(403);
    expect((await c.as("u_alice").del(`/api/documents/${docId}`)).status).toBe(204);
    expect((await c.as("u_bob").get(`/api/documents/${docId}`)).status).toBe(404);
    const shared = await c.as("u_bob").get("/api/documents?scope=shared");
    expect(shared.body.documents.find((d: { docId: string }) => d.docId === docId)).toBeUndefined();
  });
});

describe("a stranger gets 404 on everything (no hint the doc exists)", () => {
  it("read, save, rename, share, delete", async () => {
    const other = await c.as("u_bob").post("/api/documents", { title: "Bob private" });
    const id = other.body.docId;
    const alice = c.as("u_alice");
    expect((await alice.get(`/api/documents/${id}`)).status).toBe(404);
    expect((await alice.patch(`/api/documents/${id}`, { content: docWith("x"), baseVersion: 1 })).status).toBe(404);
    expect((await alice.patch(`/api/documents/${id}`, { title: "x" })).status).toBe(404);
    expect((await alice.get(`/api/documents/${id}/shares`)).status).toBe(404);
    expect((await alice.del(`/api/documents/${id}`)).status).toBe(404);
    expect((await alice.get(`/api/documents/does-not-exist`)).status).toBe(404);
  });
});

describe("sharing rules", () => {
  it("lists shared docs with the right role and removes access", async () => {
    const shared = await c.as("u_carol").get("/api/documents?scope=shared");
    const row = shared.body.documents.find((d: { docId: string }) => d.docId === docId);
    expect(row.myRole).toBe("viewer");
    expect(row.owner.name).toBe("Alice Rao");
    expect((await c.as("u_alice").del(`/api/documents/${docId}/shares/u_carol`)).status).toBe(200);
    expect((await c.as("u_carol").get(`/api/documents/${docId}`)).status).toBe(404);
  });

  it("re-sharing updates the role without a duplicate", async () => {
    await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "BOB@ajaia.test ", role: "viewer" });
    const r = await c.as("u_alice").get(`/api/documents/${docId}/shares`);
    const bobs = r.body.shares.filter((s: { user: { userId: string } }) => s.user.userId === "u_bob");
    expect(bobs).toHaveLength(1);
    expect(bobs[0].role).toBe("viewer");
    expect((await c.as("u_bob").patch(`/api/documents/${docId}`, { content: docWith("x"), baseVersion: 1 })).status).toBe(403);
  });

  it("rejects unknown emails and sharing with yourself", async () => {
    const r1 = await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "dan@ajaia.test", role: "editor" });
    expect(r1.status).toBe(400);
    expect(r1.body.error.message).toMatch(/No user with that email/);
    const r2 = await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "alice@ajaia.test", role: "editor" });
    expect(r2.status).toBe(400);
  });
});

describe("saving", () => {
  it("returns 409 when the base version is stale (no silent overwrite)", async () => {
    expect((await c.as("u_alice").patch(`/api/documents/${docId}`, { content: docWith("one"), baseVersion: 1 })).status).toBe(200);
    const stale = await c.as("u_bob").patch(`/api/documents/${docId}`, { content: docWith("two"), baseVersion: 1 });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe("CONFLICT");
  });

  it("rejects content outside the editor schema, unsafe links and oversized docs", async () => {
    const bad = { type: "doc", content: [{ type: "script", content: [{ type: "text", text: "alert(1)" }] }] };
    expect((await c.as("u_alice").patch(`/api/documents/${docId}`, { content: bad, baseVersion: 1 })).status).toBe(400);
    const jsLink = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }],
    };
    expect((await c.as("u_alice").patch(`/api/documents/${docId}`, { content: jsLink, baseVersion: 1 })).status).toBe(400);
    const big = docWith("a".repeat(400_000));
    expect((await c.as("u_alice").patch(`/api/documents/${docId}`, { content: big, baseVersion: 1 })).status).toBe(413);
  });

  it("validates titles", async () => {
    const r = await c.as("u_alice").patch(`/api/documents/${docId}`, { title: "   " });
    expect(r.status).toBe(400);
  });
});

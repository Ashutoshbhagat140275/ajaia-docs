import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { makeClient, startTestDb } from "./helpers";
import type { Broadcaster } from "../src/ws/broadcaster";

let db: Awaited<ReturnType<typeof startTestDb>>;
let c: Awaited<ReturnType<typeof makeClient>>;
let docId: string;
beforeAll(async () => {
  db = await startTestDb();
  c = await makeClient();
  docId = (await c.as("u_alice").post("/api/documents", { title: "Live" })).body.docId;
  await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "bob@ajaia.test", role: "editor" });
  await c.as("u_alice").put(`/api/documents/${docId}/shares`, { email: "carol@ajaia.test", role: "viewer" });
});
afterAll(() => db.close());

/** Fake broadcaster: records what each connection would receive. */
function fake() {
  const inbox: Record<string, string[]> = {};
  const closed: string[] = [];
  const b: Broadcaster = {
    async send(id, msg) {
      (inbox[id] ??= []).push(msg);
      return true;
    },
    async close(id) {
      closed.push(id);
    },
  };
  return { b, inbox, closed };
}

const yUpdate = (text: string) => {
  const d = new Y.Doc();
  d.getXmlFragment("default").insert(0, [new Y.XmlText(text)]);
  return Buffer.from(Y.encodeStateAsUpdate(d)).toString("base64");
};

describe("live editing rules", async () => {
  const h = await import("../src/ws/handlers");
  const updates = await import("../src/repos/docUpdates");

  it("refuses a stranger, a bad token and a missing doc", async () => {
    const other = (await c.as("u_bob").post("/api/documents", { title: "Bob only" })).body.docId;
    expect((await h.onConnect({ connectionId: "x1", token: c.tokens.u_alice, docId: other })).status).toBe(403);
    expect((await h.onConnect({ connectionId: "x2", token: "nope", docId })).status).toBe(401);
    expect((await h.onConnect({ connectionId: "x3", token: c.tokens.u_alice, docId: "missing" })).status).toBe(403);
  });

  it("relays editor updates to others (not the sender) and stores them; drops viewer updates", async () => {
    const { b, inbox } = fake();
    for (const [id, user] of [["a", "u_alice"], ["bo", "u_bob"], ["ca", "u_carol"]] as const)
      expect((await h.onConnect({ connectionId: id, token: c.tokens[user], docId })).status).toBe(200);

    const before = (await updates.listUpdates(docId)).length;
    await h.onMessage("bo", JSON.stringify({ type: "update", data: yUpdate("hi") }), b);
    expect(inbox.a?.[0]).toContain('"update"');
    expect(inbox.ca?.[0]).toContain('"update"');
    expect(inbox.bo).toBeUndefined();
    expect((await updates.listUpdates(docId)).length).toBe(before + 1);

    await h.onMessage("ca", JSON.stringify({ type: "update", data: yUpdate("viewer edit") }), b);
    expect((await updates.listUpdates(docId)).length).toBe(before + 1);
    expect(inbox.a).toHaveLength(1);
  });

  it("relays presence (awareness) without storing it", async () => {
    const { b, inbox } = fake();
    const before = (await updates.listUpdates(docId)).length;
    await h.onMessage("ca", JSON.stringify({ type: "awareness", data: "AAA=" }), b);
    expect(inbox.a?.[0]).toContain('"awareness"');
    expect((await updates.listUpdates(docId)).length).toBe(before);
  });

  it("serves merged state over HTTP and seeds only once", async () => {
    const r1 = await c.as("u_bob").get(`/api/documents/${docId}/live-state`);
    const r2 = await c.as("u_carol").get(`/api/documents/${docId}/live-state`);
    expect(r1.status).toBe(200);
    expect(r2.body.role).toBe("viewer");
    const seeds = (await updates.listUpdates(docId)).filter((u) => u.kind === "seed");
    expect(seeds.length).toBeLessThanOrEqual(1);
  });

  it("compacts into one row and writes a JSON snapshot when the last person leaves", async () => {
    await h.onDisconnect("a");
    await h.onDisconnect("bo");
    await h.onDisconnect("ca");
    const rows = await updates.listUpdates(docId);
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe("compacted");
    const doc = await c.as("u_alice").get(`/api/documents/${docId}`);
    expect(JSON.stringify(doc.body.content)).toContain("hi");
    expect(JSON.stringify(doc.body.content)).not.toContain("viewer edit");
  });

  it("closes a removed user's live connection", async () => {
    const { b, inbox, closed } = fake();
    const { setBroadcaster } = await import("../src/ws/broadcaster");
    setBroadcaster(b);
    await h.onConnect({ connectionId: "bob2", token: c.tokens.u_bob, docId });
    await c.as("u_alice").del(`/api/documents/${docId}/shares/u_bob`);
    expect(inbox.bob2?.[0]).toContain("FORBIDDEN");
    expect(closed).toContain("bob2");
    setBroadcaster(undefined);
  });
});

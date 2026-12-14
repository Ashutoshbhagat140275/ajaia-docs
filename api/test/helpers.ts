import dynalite from "dynalite";
import type { AddressInfo } from "node:net";
import request from "supertest";
import { randomBytes } from "node:crypto";

/** Starts an in-memory DynamoDB on a free port with fresh tables, so tests never touch `npm run dev` data. */
export async function startTestDb() {
  const server = dynalite({ createTableMs: 0, deleteTableMs: 0, updateTableMs: 0 });
  await new Promise<void>((r) => server.listen(0, () => r()));
  const port = (server.address() as AddressInfo).port;
  process.env.DYNAMO_ENDPOINT = `http://127.0.0.1:${port}`;
  process.env.TABLE_PREFIX = `t${randomBytes(3).toString("hex")}-`;
  process.env.JWT_SECRET = "test-secret";
  const { createTablesLocal } = await import("../src/db/tables");
  await createTablesLocal(process.env.DYNAMO_ENDPOINT);
  return { close: () => new Promise<void>((r) => server.close(() => r())) };
}

export async function makeClient() {
  const { createApp } = await import("../src/app");
  const app = createApp();
  const tokens: Record<string, string> = {};
  for (const id of ["u_alice", "u_bob", "u_carol"]) {
    const r = await request(app).post("/api/session").send({ userId: id });
    tokens[id] = r.body.token;
  }
  const as = (userId: "u_alice" | "u_bob" | "u_carol") => {
    const auth = { Authorization: `Bearer ${tokens[userId]}` };
    return {
      get: (url: string) => request(app).get(url).set(auth),
      post: (url: string, body?: object) => request(app).post(url).set(auth).send(body ?? {}),
      patch: (url: string, body: object) => request(app).patch(url).set(auth).send(body),
      put: (url: string, body: object) => request(app).put(url).set(auth).send(body),
      del: (url: string) => request(app).delete(url).set(auth),
    };
  };
  return { app, as, tokens };
}

export const docWith = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

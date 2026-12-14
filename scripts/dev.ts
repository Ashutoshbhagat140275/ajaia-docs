/**
 * One command for local development (no Docker, no Java, no AWS account):
 * dynalite (in-memory DynamoDB) :4567 -> tables -> seed -> API :3001 + WebSocket :3002 (same process) -> Vite :5173.
 * Data lives in memory and is re-seeded on every start.
 */
import { spawn } from "node:child_process";
import dynalite from "dynalite";

const DB_PORT = Number(process.env.DB_PORT ?? 4567);
const API_PORT = Number(process.env.API_PORT ?? 3001);
const WS_PORT = Number(process.env.WS_PORT ?? 3002);
/** Web port: 5173 unless PORT/WEB_PORT says otherwise (e.g. 5173 is taken by another project). */
const WEB_PORT = process.env.WEB_PORT ?? process.env.PORT ?? "5173";
process.env.WEB_PORT = WEB_PORT;
process.env.VITE_API_URL ??= `http://localhost:${API_PORT}`;
process.env.VITE_WS_URL ??= `ws://localhost:${WS_PORT}`;
process.env.DYNAMO_ENDPOINT ??= `http://localhost:${DB_PORT}`;
process.env.TABLE_PREFIX ??= "local-";
process.env.ALLOWED_ORIGINS ??= `http://localhost:${WEB_PORT},http://127.0.0.1:${WEB_PORT}`;

async function main() {
  await new Promise<void>((resolve, reject) => {
    const server = dynalite({ createTableMs: 0, deleteTableMs: 0, updateTableMs: 0 });
    server.on("error", reject);
    server.listen(DB_PORT, () => resolve());
  });
  console.log(`dynalite on :${DB_PORT}`);

  const { createTablesLocal } = await import("../api/src/db/tables");
  await createTablesLocal(process.env.DYNAMO_ENDPOINT!);
  const { seed } = await import("./seed");
  await seed();

  const { createApp } = await import("../api/src/app");
  createApp().listen(API_PORT, () => console.log(`API on http://localhost:${API_PORT}`));
  const { startLocalWsServer } = await import("../api/src/ws/local");
  startLocalWsServer(WS_PORT);
  console.log(`WebSocket on ws://localhost:${WS_PORT}`);

  if (!process.argv.includes("--no-web")) {
    const web = spawn("npm run dev -w web", { stdio: "inherit", shell: true, env: process.env });
    const stop = () => {
      web.kill();
      process.exit(0);
    };
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

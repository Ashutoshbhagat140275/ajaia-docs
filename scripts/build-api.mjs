// Bundles each Lambda into one file (we bundle ourselves: SAM's built-in esbuild struggles with npm workspaces).
import { build } from "esbuild";
import { rmSync } from "node:fs";

rmSync("api/dist", { recursive: true, force: true });
const common = {
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  sourcemap: true,
  minify: false,
  logLevel: "info",
  // The AWS SDK v3 ships inside the Lambda Node 22 runtime.
  external: ["@aws-sdk/*"],
};
await build({ ...common, entryPoints: ["api/src/lambda.ts"], outfile: "api/dist/http/index.js" });
await build({ ...common, entryPoints: ["api/src/ws/lambda.ts"], outfile: "api/dist/ws/index.js" });

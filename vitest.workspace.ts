import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  { test: { name: "shared", include: ["shared/src/**/*.test.ts"], environment: "node" } },
  { test: { name: "api", include: ["api/test/**/*.test.ts"], environment: "node", testTimeout: 20000, hookTimeout: 20000 } },
  { test: { name: "web", include: ["web/src/**/*.test.ts"], environment: "jsdom" } },
]);

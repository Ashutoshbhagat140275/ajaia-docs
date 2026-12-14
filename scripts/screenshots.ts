/** Screenshots of the deployed app (read-only: opens existing docs, changes nothing).
 *   npx tsx scripts/screenshots.ts [baseUrl] [outDir]
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.argv[2] ?? "https://main.d311axgebfyym1.amplifyapp.com";
const OUT = resolve(process.argv[3] ?? "screenshots");
mkdirSync(OUT, { recursive: true });

async function signIn(page: Page, name: string) {
  await page.goto(`${BASE}/login`);
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await page.getByRole("heading", { name: "Documents", exact: true }).waitFor();
  await page.getByRole("table").or(page.getByText("No documents yet")).first().waitFor();
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "msedge" });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })).newPage();
  const shot = (name: string) => page.screenshot({ path: `${OUT}/${name}.png` });

  await page.goto(`${BASE}/login`);
  await page.getByRole("button", { name: /Alice Rao/ }).waitFor();
  await shot("1-pick-a-demo-user");

  await signIn(page, "Alice Rao");
  await shot("2-documents-list");

  await page.getByRole("link", { name: "Welcome to Ajaia Docs" }).click();
  await page.getByRole("status").filter({ hasText: "Live" }).waitFor();
  await page.waitForTimeout(800);
  await shot("3-editor-owner");

  await page.getByRole("button", { name: "Share" }).click();
  await page.getByText("People with access").waitFor();
  await page.getByLabel("Role for Bob Mehta").waitFor();
  await shot("4-share-dialog");
  await page.getByRole("button", { name: "Done" }).click();

  await page.getByRole("button", { name: "Switch user" }).click();
  await signIn(page, "Bob Mehta");
  await page.getByRole("tab", { name: /Shared with me/ }).click();
  await page.getByRole("link", { name: "Welcome to Ajaia Docs" }).waitFor();
  await shot("5-shared-with-me-bob");

  await page.getByRole("button", { name: "Switch user" }).click();
  await signIn(page, "Carol Diaz");
  await page.getByRole("tab", { name: /Shared with me/ }).click();
  await page.getByRole("link", { name: "Welcome to Ajaia Docs" }).click();
  await page.getByText("View only").first().waitFor();
  await page.waitForTimeout(800);
  await shot("6-viewer-read-only-carol");

  await browser.close();
  console.log("saved to", OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

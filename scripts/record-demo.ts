/**
 * Records a captioned walkthrough of the deployed app (no voice) with Playwright, using the installed Edge.
 *   npx tsx scripts/record-demo.ts [baseUrl] [outDir]
 * Bob types from a second, unrecorded browser so the recording shows live editing from Alice's side.
 * The demo documents are deleted at the end, so the live demo data stays clean.
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const BASE = process.argv[2] ?? "https://main.d311axgebfyym1.amplifyapp.com";
const OUT = resolve(process.argv[3] ?? "video");
const SIZE = { width: 1280, height: 800 };
/** PACE=2 doubles every caption hold and typing delay (room to talk over the video). */
const PACE = Number(process.env.PACE ?? 2);
mkdirSync(OUT, { recursive: true });

async function caption(page: Page, text: string, holdMs = 2500) {
  await page.evaluate((t) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      el.setAttribute("aria-hidden", "true");
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)", zIndex: "99999",
        maxWidth: "980px", padding: "12px 20px", borderRadius: "6px", background: "rgba(23,23,23,.92)",
        color: "#fff", font: "500 19px/1.4 Inter, system-ui, sans-serif", textAlign: "center", pointerEvents: "none",
        boxShadow: "0 8px 24px rgba(0,0,0,.18)",
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
  await page.waitForTimeout(holdMs * PACE);
}

async function signIn(page: Page, name: string) {
  await page.goto(`${BASE}/login`);
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await page.getByRole("heading", { name: "Documents", exact: true }).waitFor();
}

const SAMPLE_MD = `# Onboarding checklist

Notes for a new teammate's **first week**.

## Day one
- Laptop and accounts
- Meet the team and pick a *buddy*

## Day two
1. Read the product overview
2. Ship a small first change
`;

async function main() {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "msedge" });
  const rec = await browser.newContext({ viewport: SIZE, recordVideo: { dir: OUT, size: SIZE } });
  const helper = await browser.newContext({ viewport: SIZE }); // Bob's typing, not recorded
  const a = await rec.newPage();
  const created: string[] = [];

  // 1. Sign-in
  await a.goto(`${BASE}/login`);
  await a.waitForTimeout(800);
  await caption(a, "Ajaia Docs: a small collaborative editor. Three demo users, no passwords. One user per browser tab.", 4500);
  await a.getByRole("button", { name: /Alice Rao/ }).hover();
  await caption(a, "Alice owns the Welcome doc; Bob is an Editor on it; Carol is a Viewer.", 3500);
  await a.getByRole("button", { name: /Alice Rao/ }).click();
  await a.getByRole("heading", { name: "Documents", exact: true }).waitFor();
  await caption(a, "Her documents: My documents and Shared with me, title search, Import file and New document.", 4000);

  // 2. Create, rename, format
  await a.getByRole("button", { name: "New document" }).first().click();
  const title = a.getByLabel("Document title");
  await title.waitFor();
  created.push(a.url().split("/d/")[1]);
  await caption(a, "Create a document and rename it. Everything saves on its own.", 1500);
  await title.fill("");
  await title.pressSequentially("Launch plan", { delay: PACE * 70 });
  await title.press("Enter");
  const ed = a.locator(".ProseMirror");
  await ed.click();
  await caption(a, "Rich text: headings, bold, italic, underline, lists, links and alignment.", 600);
  await a.getByLabel("Text style").selectOption("1");
  await a.keyboard.type("Launch plan", { delay: PACE * 45 });
  await a.keyboard.press("Enter");
  await a.keyboard.type("We ship the beta on ", { delay: PACE * 35 });
  await a.keyboard.press("Control+B");
  await a.keyboard.type("Friday", { delay: PACE * 45 });
  await a.keyboard.press("Control+B");
  await a.keyboard.type(". The plan is ", { delay: PACE * 35 });
  await a.keyboard.press("Control+I");
  await a.keyboard.type("short on purpose", { delay: PACE * 45 });
  await a.keyboard.press("Control+I");
  await a.keyboard.type(".", { delay: PACE * 35 });
  await a.keyboard.press("Enter");
  await a.getByRole("button", { name: "Bulleted list" }).click();
  await a.keyboard.type("Final QA pass", { delay: PACE * 40 });
  await a.keyboard.press("Enter");
  await a.keyboard.type("Release notes", { delay: PACE * 40 });
  await a.keyboard.press("Enter");
  await a.keyboard.type("Announce to the team", { delay: PACE * 40 });
  await caption(a, "The status shows Saved and Live; formatting is kept after a refresh.", 3000);

  // 3. Share
  await a.getByRole("button", { name: "Share" }).click();
  await caption(a, "Only the owner can share: add people by email as Editor or Viewer.", 2000);
  await a.getByLabel("Add people by email").pressSequentially("bob@ajaia.test", { delay: PACE * 60 });
  await a.getByRole("button", { name: "Add" }).click();
  await a.getByText("Shared with Bob Mehta as Editor").waitFor();
  await a.waitForTimeout(1200);
  await a.getByLabel("Add people by email").pressSequentially("carol@ajaia.test", { delay: PACE * 60 });
  await a.locator("#share-role").selectOption("viewer");
  await a.getByRole("button", { name: "Add" }).click();
  await a.getByText("Shared with Carol Diaz as Viewer").waitFor();
  await caption(a, "Roles can be changed or removed here. The server enforces every rule, not just the screen.", 3500);
  await a.getByRole("button", { name: "Done" }).click();

  // 4. Live editing (Bob types from another browser)
  const b = await helper.newPage();
  await signIn(b, "Bob Mehta");
  await b.goto(`${BASE}/d/${created[0]}`);
  const edB = b.locator(".ProseMirror");
  await edB.waitFor();
  await b.waitForFunction(() => document.querySelector(".ProseMirror")?.getAttribute("contenteditable") === "true");
  await caption(a, "Bob opens the same document from another browser. His avatar joins the presence bar.", 3000);
  await edB.click();
  await b.keyboard.press("Control+End");
  await b.keyboard.press("Enter");
  await b.keyboard.type("Bob: I'll take the release notes.", { delay: PACE * 90 });
  await caption(a, "His edits and his named cursor appear live: Yjs over an API Gateway WebSocket.", 4500);
  await b.close();
  await a.waitForTimeout(1500);

  // 5. Import
  await a.getByRole("link", { name: "Back to documents" }).click();
  await a.getByRole("heading", { name: "Documents", exact: true }).waitFor();
  await caption(a, "Import a .txt, .md, .docx or .html file (up to 5 MB). It becomes a new document you own.", 2500);
  const mdPath = join(OUT, "onboarding.md");
  writeFileSync(mdPath, SAMPLE_MD);
  await a.locator('input[type="file"]').setInputFiles(mdPath);
  await a.waitForURL(/\/d\//);
  created.push(a.url().split("/d/")[1]);
  await a.locator(".ProseMirror h1").waitFor();
  await caption(a, "Markdown headings, bold, italic and lists come through as real formatting. Scripts and unsafe links are removed.", 4500);

  // 6. Bob's view
  await a.getByRole("button", { name: "Switch user" }).click();
  await a.getByRole("button", { name: /Bob Mehta/ }).click();
  await a.getByRole("tab", { name: /Shared with me/ }).click();
  await a.getByRole("link", { name: "Launch plan" }).waitFor();
  await caption(a, "Switching to Bob: the plan is under Shared with me, with his Editor role.", 3500);
  await a.getByRole("link", { name: "Launch plan" }).click();
  await a.locator(".ProseMirror").waitFor();
  await caption(a, "As an Editor he can write, but can't rename, share or delete. It shows who owns it.", 4000);

  // 7. Carol's view
  await a.getByRole("button", { name: "Switch user" }).click();
  await a.getByRole("button", { name: /Carol Diaz/ }).click();
  await a.getByRole("tab", { name: /Shared with me/ }).click();
  await a.getByRole("link", { name: "Launch plan" }).click();
  await a.getByText("View only").first().waitFor();
  await caption(a, "Carol is a Viewer: no toolbar, read-only, and she still sees changes live.", 4000);

  // 8. Owner deletes (also cleans the live demo)
  await a.getByRole("button", { name: "Switch user" }).click();
  await a.getByRole("button", { name: /Alice Rao/ }).click();
  await a.getByRole("heading", { name: "Documents", exact: true }).waitFor();
  await a.getByRole("link", { name: "Launch plan" }).waitFor(); // the list loads after the heading
  for (const t of ["onboarding", "Launch plan"]) {
    const btn = a.getByRole("button", { name: `More actions for ${t}` });
    if (!(await btn.count())) continue;
    await btn.click();
    await a.getByRole("menuitem", { name: "Delete" }).click();
    await caption(a, "Owners can delete. People it was shared with lose access.", 1800);
    await a.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await a.getByText("Document deleted").first().waitFor();
    await a.waitForTimeout(800);
  }
  await caption(a, "Key decisions: roles enforced on the server (no access = 404), content stored as schema-checked JSON (never HTML), version checks so nothing is overwritten silently.", 6000);
  await caption(a, "Deliberately cut: real login, attachments, comments, version history and a phone layout. Depth in editing, sharing and live sync instead.", 5500);
  await caption(a, "Built with Claude Code: requirements → spec → design → code → tests. A browser test run against AWS caught a Lambda-throttling bug, now fixed.", 6000);
  await caption(a, "React + TipTap on Amplify · Express on Lambda · Yjs over WebSocket · DynamoDB. 40 tests + live browser tests.", 5000);

  const video = a.video();
  await rec.close();
  await helper.close();
  await browser.close();
  console.log("video:", await video?.path());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

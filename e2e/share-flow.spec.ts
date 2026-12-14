import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, name: "Alice Rao" | "Bob Mehta" | "Carol Diaz") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name: "Documents", exact: true })).toBeVisible();
}

test("Alice creates and formats a doc, shares it with Bob, and they edit it live together", async ({ browser }) => {
  const alice = await (await browser.newContext()).newPage();
  const bob = await (await browser.newContext()).newPage();

  // Alice: create, rename, format.
  await signIn(alice, "Alice Rao");
  await alice.getByRole("button", { name: "New document" }).first().click();
  const title = alice.getByLabel("Document title");
  await title.fill("E2E doc");
  await title.press("Enter");
  const editorA = alice.locator(".ProseMirror");
  await expect(editorA).toHaveAttribute("contenteditable", "true");
  await editorA.click();
  await alice.keyboard.press("Control+B");
  await alice.keyboard.type("Bold from Alice");
  await expect(editorA.locator("strong")).toHaveText("Bold from Alice");

  // Alice: share with Bob as Editor.
  await alice.getByRole("button", { name: "Share" }).click();
  await expect(alice.getByRole("dialog")).toContainText("Share “E2E doc”"); // shows the renamed title
  await alice.getByLabel("Add people by email").fill("bob@ajaia.test");
  await alice.getByRole("button", { name: "Add" }).click();
  await expect(alice.getByText("Shared with Bob Mehta as Editor")).toBeVisible();
  await alice.getByRole("button", { name: "Done" }).click();

  // Bob: sees it under "Shared with me" as Editor, opens it, sees Alice's bold text.
  await signIn(bob, "Bob Mehta");
  await bob.getByRole("tab", { name: /Shared with me/ }).click();
  const row = bob.getByRole("row").filter({ hasText: "E2E doc" });
  await expect(row.getByText("Editor")).toBeVisible();
  await row.getByRole("link", { name: "E2E doc" }).click();
  const editorB = bob.locator(".ProseMirror");
  await expect(editorB.locator("strong")).toHaveText("Bold from Alice");
  await expect(bob.getByText("Owned by Alice Rao")).toBeVisible();
  await expect(bob.getByRole("button", { name: "Share" })).toHaveCount(0);

  // Live: Bob types, Alice sees it without reloading.
  await expect(editorB).toHaveAttribute("contenteditable", "true");
  await editorB.click();
  await bob.keyboard.press("End");
  await bob.keyboard.press("Enter");
  await bob.keyboard.type("Hello from Bob");
  await expect(editorA).toContainText("Hello from Bob");
  await expect(alice.getByRole("status").filter({ hasText: "Live" })).toBeVisible();

  // Alice deletes it (also keeps a deployed demo clean); Bob loses it.
  await alice.goto("/");
  await alice.getByRole("button", { name: "More actions for E2E doc" }).click();
  await alice.getByRole("menuitem", { name: "Delete" }).click();
  await alice.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(alice.getByText("Document deleted")).toBeVisible();
  await expect(alice.getByRole("link", { name: "E2E doc" })).toHaveCount(0);
});

test("a viewer gets a read-only document", async ({ page }) => {
  await signIn(page, "Carol Diaz");
  await page.getByRole("tab", { name: /Shared with me/ }).click();
  await page.getByRole("link", { name: "Welcome to Ajaia Docs" }).click();
  await expect(page.getByText("View only — you'll see changes live.")).toBeVisible();
  await expect(page.locator(".ProseMirror")).toHaveAttribute("contenteditable", "false");
  await expect(page.getByRole("toolbar", { name: "Formatting" })).toHaveCount(0);
});

# 04 - Screens

## General rules
- Desktop-first (≥ 1024 px), still usable on a tablet (≥ 768 px). No mobile-specific layout.
- Tailwind only. Neutral grays, one accent (`blue-600`), white "page" for the editor (max width ~ 800 px, centered, like a paper sheet).
- Header on every signed-in screen: app name "Ajaia Docs" (links to `/`), current user avatar + name, "Switch user" button.
- Avatars = colored circle with initials, color from `SEEDED_USERS.color`.
- Toasts (small messages at the bottom-right) for success and errors; they disappear after 4 s; errors stay until closed.
- API errors: show `error.message` from the server. 401 anywhere → clear session → go to `/login` with toast "Please pick a user again."
- Every button has a visible label or `aria-label`; dialogs close on Esc and trap focus; keyboard shortcuts work in the editor (Ctrl+B/I/U/Z/Y).
- Loading: skeleton rows or a small spinner, never a blank screen.
- Routes (React Router): `/login`, `/` (documents list), `/d/:docId` (editor). Not signed in → redirect to `/login`.

## M1 - Users & session

### Screen: User switcher (`/login`)
- **Who sees it:** anyone not signed in, or after "Switch user".
- **Shows:** title "Pick a demo user", short line "This demo has no passwords. Pick a user to see their documents and sharing." Three cards: avatar, name, email, and a hint ("Owns the Welcome doc", "Editor on Welcome", "Viewer on Welcome").
- **Actions:**
  | Button / action | What happens |
  |---|---|
  | Click a user card | `POST /api/session` → save token + user in localStorage → go to `/` (or the page they came from). |
- **Empty state:** none (users are fixed).
- **Errors:** API down → card area shows "Can't reach the server. Try again." + Retry button.

## M2 - Documents

### Screen: Editor (`/d/:docId`)
- **Who sees it:** anyone with a role on the doc.
- **Shows:**
  - Top bar: ← back to list, **title** (editable input for owner; plain text for others), role badge (`Owner` / `Editor` / `View only`), save status (`SaveStatus`), owner's name ("Owned by Alice Rao" when not the owner), **Share** button (owner only).
  - In M6: presence avatars + live status next to the save status (see M6 - Live editing).
  - Toolbar (`Toolbar`), hidden for viewers. Buttons in groups, each shows an "active" state when the cursor is inside that format:
    - Undo, Redo
    - Style dropdown: Normal text, Heading 1, Heading 2, Heading 3
    - Bold, Italic, Underline, Strikethrough, Inline code
    - Bulleted list, Numbered list, Code block
    - Link (prompt for URL; empty URL removes the link)
    - Align left, center, right
  - The editor "page" (TipTap `EditorContent`). Viewers: `editable: false`.
- **Actions:**
  | Button / action | What happens |
  |---|---|
  | Type / format | Content changes; autosave after 1 s idle (before M6). |
  | Autosave | `PATCH { content, baseVersion }` → status "Saving…" → "Saved" (keeps new `version`). Only one save in flight; changes during a save trigger one more save after it. |
  | Edit title + Enter or blur | `PATCH { title }`; empty title → reverts and shows "Title can't be empty". |
  | Link button | Asks for a URL; adds `https://` if no protocol is given; `javascript:` and other protocols → toast "Only http, https and mailto links are allowed." |
  | Share (owner) | Opens Share dialog (M5). |
  | ← Back | Go to `/`. If a save is pending, wait for it first. |
  | Leave tab with unsaved changes | Browser "Leave site?" prompt (`beforeunload`). |
- **Save status states:** `Saved` · `Saving…` · `Save failed – retrying` (retries 3 times: 2 s, 4 s, 8 s; then `Save failed – Retry` button) · `Changed elsewhere – Reload` (on 409: a yellow banner "This document was changed somewhere else. Reload to get the latest version." with a **Reload** button; editing pauses).
- **Empty state:** new doc shows the placeholder "Start typing…".
- **Errors:** 404 → full-page message "Document not found or you don't have access." + "Back to documents". 413 → toast "This document is too large to save."

## M3 - Documents list

### Screen: Documents (`/`)
- **Who sees it:** signed-in users.
- **Shows:**
  - Buttons: **+ New document**, **Import file** (`ImportButton`, see M4).
  - Tabs: **My documents** · **Shared with me** (tab in the URL: `/?tab=shared`).
  - Search box "Search by title" (filters as you type, 300 ms pause, sends `q`).
  - Table rows: title, owner (avatar + name), your role badge, "Edited 5 min ago" (relative time; exact time on hover). Sorted newest first.
  - Owner rows have a ⋯ menu with **Delete**.
- **Actions:**
  | Button / action | What happens |
  |---|---|
  | + New document | `POST /api/documents` → open `/d/:docId` with the title selected. |
  | Click a row | Open `/d/:docId`. |
  | Switch tab | Load `scope=owned` or `scope=shared`. |
  | Delete (owner) | Confirm dialog "Delete "<title>"? This can't be undone. People you shared it with lose access." → `DELETE` → row disappears, toast "Document deleted". |
- **Empty state:** My documents: "No documents yet. Create one or import a file." with both buttons. Shared with me: "Nothing shared with you yet. When someone shares a document with you, it shows up here." Search with no matches: "No documents match "<q>"."
- **Errors:** load fails → "Couldn't load documents." + Retry.

## M4 - File import

### Component: Import button (on Documents screen)
- **Who sees it:** signed-in users.
- **Shows:** button **Import file** with helper text under it: "Supports .txt, .md, .docx, .html — up to 5 MB". The file picker uses `accept=".txt,.md,.docx,.html"`.
- **Actions:**
  | Button / action | What happens |
  |---|---|
  | Pick a file | Check extension + size (≤ 5 MB) + not empty → convert in the browser (`web/src/import/convert.ts`) → `POST /api/documents/import` → open the new doc, toast "Imported <file name>". Button shows "Importing…" and is disabled meanwhile. |
- **Conversion (`fileToHtml` → `htmlToDoc`):**
  - `.txt` → each line becomes a paragraph (HTML-escaped first).
  - `.md` → `marked` → HTML.
  - `.docx` → `mammoth.convertToHtml` (images dropped: `convertImage` returns nothing).
  - `.html` → read as text.
  - Then **DOMPurify** cleans the HTML, then TipTap's `generateJSON(html, editorExtensions)` turns it into JSON (anything the editor doesn't support is dropped, e.g. tables become text, images vanish).
- **Errors (toast, nothing is created):**
  - Wrong type: "Only .txt, .md, .docx and .html files are supported."
  - Over 5 MB: "This file is larger than 5 MB."
  - Empty file / nothing left after conversion: "This file has no text we can import."
  - Corrupt .docx: "We couldn't read this Word file. Try saving it again or export as .txt."
  - Server 400/413: show the server message.

## M5 - Sharing

### Dialog: Share (`ShareDialog`, from the Editor)
- **Who sees it:** owner only.
- **Shows:** title "Share "<doc title>"", an email input with suggestions (the other seeded users), a role select (Viewer / Editor, default Editor), **Add** button. Below: "People with access": owner row (avatar, name, "Owner", no controls), then each share: avatar, name, email, role select, **Remove** (×). Small note: "Viewers can read and see live changes. Editors can also edit the text. Only you can rename, share or delete."
- **Actions:**
  | Button / action | What happens |
  |---|---|
  | Add | `PUT /shares { email, role }` → list refreshes, input clears, toast "Shared with Bob Mehta as Editor". |
  | Change role select | `PUT /shares` with the same email + new role → toast "Bob Mehta is now a Viewer". |
  | Remove | `DELETE /shares/:userId` → row disappears, toast "Removed Bob Mehta". |
  | Esc / Close | Close the dialog. |
- **Empty state:** "Only you have access."
- **Errors:** server message under the input (unknown email, own email). Add button disabled while the email is empty or a request is running.

## M6 - Live editing

### Editor changes when live editing is on
- **Who sees it:** everyone with a role on the doc.
- **Shows:**
  - **Presence bar** (`PresenceBar`): avatars of the people who have this doc open now (yourself first, marked "You"); hover shows name + role. More than 4 → "+N".
  - **Live status:** `● Live` (green) · `Reconnecting…` (amber, after a drop; tries again after 1, 2, 4, 8 s, max 10 s) · `Offline` (gray, after 30 s; the editor becomes read-only with the note "You're offline. Changes can't be saved until you reconnect.").
  - **Cursors:** other editors' cursors and selections in their color with a name label (TipTap `CollaborationCaret`).
  - Save status shows `Saved` when the last update was sent (no "Saving…" flicker for each keystroke).
  - Viewers: banner chip "View only — you'll see changes live." Toolbar hidden.
- **Actions:**
  | Button / action | What happens |
  |---|---|
  | Open the editor | Connect WebSocket → `GET /live-state` → apply → editor becomes editable (owner/editor). Until then: skeleton + "Connecting…". |
  | Type | Yjs update sent over the WebSocket; others see it at once. |
  | Access removed while open | Server sends `error FORBIDDEN` → full-page "Your access to this document was removed." + Back button. |
- **Fallback (if M6 is cut):** the editor keeps the HTTP autosave + 409 banner from M2. Nothing else changes.
- **Errors:** live-state fails → "Couldn't load this document. Retry." Connect refused (403/401) → same as the 404 page / login redirect.

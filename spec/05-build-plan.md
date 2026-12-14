# 05 - Build Plan

How to use:
- Build one task per Claude Code session, in order.
- Run each session as described in `07-agent-playbook.md` (start message, model, tests, progress notes).
- Each task has a **Read only** line: read just those spec sections, not whole files (how to read it: `07-agent-playbook.md` section 4).
- Tick the box when a task is done and checked.
- **Time box:** the whole build is 4–6 hours. The hour marks after each phase are targets. At the phase 2 check (~3 h), decide whether phase 3 goes ahead (see T2.3).

## Phase 1: Core editor - a user picks themselves, creates, formats, autosaves, renames and deletes documents on the live URL (target ~1.75 h)

### [ ] T1.1 Project setup and empty deploy
- **Read only:** 01 The big picture, Parts, Folder structure, Environment variables, Environments, Local development, Deployment · 02 Overview
- **Goal:** Create the repo and all three packages, run everything locally with one command, and deploy an empty app to AWS.
- **Builds:**
  - `git init`, `.gitignore` (node_modules, dist, .aws-sam, .env*.local, samconfig.toml), root `package.json` with workspaces `web`, `api`, `shared` and scripts `dev`, `test`, `build:api`, `deploy:api`, `seed`, `test:e2e`; `tsconfig.base.json`.
  - `web`: Vite + React + TypeScript + Tailwind + React Router; one placeholder page that calls `GET /api/health` and shows "API ok".
  - `api`: `createApp()` in `app.ts` with cors (`ALLOWED_ORIGINS`), JSON body limit 1 MB, `GET /api/health`, `errors.ts` error handler; `lambda.ts` (serverless-http) and `local.ts` (port 3001); `db/client.ts`; `db/tables.ts` with all 4 table definitions and `createTablesLocal()`.
  - `scripts/dev.ts`: dynalite in memory (:4567) → create tables → start api + Vite (via `concurrently`). (The ws server and seed join in later tasks.)
  - `scripts/build-api.mjs` (esbuild → `api/dist/http/index.js`).
  - `template.yaml`: HttpApi + `ApiFunction` (nodejs22.x, `CodeUri: api/dist/http`), 4 DynamoDB tables (on-demand, GSIs and TTL as in 02 Overview), parameters `JwtSecret` (NoEcho) and `AllowedOrigins`, output `HttpApiUrl`.
  - `amplify.yml` at the root; root `vitest.config.ts` with projects `api`, `shared`, `web`; one smoke test `api/test/health.test.ts`.
  - Push to a new GitHub repo; deploy the backend with `npm run deploy:api`.
  - **User step (console):** create the Amplify app from the GitHub repo (branch `main`, region ap-south-1), set `VITE_API_URL`, add the SPA rewrite rule from 01 Deployment. Then re-deploy the backend with `AllowedOrigins` set to the Amplify URL.
  - Write the live URLs into 01 Environments.
- **Depends on:** none
- **Done when:**
  - `npm install` then `npm run dev` opens http://localhost:5173 showing "API ok", with no Docker or Java installed.
  - Opening the Amplify URL shows "API ok" (it reaches the Lambda in ap-south-1).
  - `npm test` passes the health smoke test.
  - `git status` shows no `.env.local`, `samconfig.toml` or `.aws-sam` files tracked.
- **Tests:** `api/test/health.test.ts` (Supertest: `GET /api/health` → 200 `{ ok: true }`); `api/test/setup.ts` starts dynalite on a random port and creates tables (reused by later tests).

### [ ] T1.2 Users, session and access rules
- **Read only:** 02 Seeded users (in code), Access rules · 03 Conventions, M1 - Session · 04 General rules, M1 - Users & session · 01 Security · 08 Overview, How to build it in code, Layout patterns, General rules, M1 - Users & session · pic design/screens/m1-users-session/user-switcher.png
- **Goal:** Users pick themselves from a switcher and every API call knows who they are; the access rule table exists as code.
- **Builds:** `shared/src/users.ts`, `shared/src/access.ts` (`can`), `shared/src/types.ts`, `shared/src/schemas.ts` (session schema); `api/src/auth.ts` (`signToken`, `requireUser`), `routes/session.ts` (`POST /api/session`, `GET /api/users`); `web/src/lib/session.ts`, `web/src/lib/api.ts` (adds token, 401 → `/login`), `LoginPage.tsx`, header with avatar + "Switch user", route guard, `Toasts.tsx`; `scripts/seed.ts` (both seed docs + 2 shares, local and `--aws`) wired into `scripts/dev.ts`; wire in design tokens from `web/src/styles/tokens.css` (`@import` after Tailwind in `web/src/index.css`, Google Fonts link in `web/index.html`), plus the base components `Button`, `Avatar`, `RoleBadge`, `AppHeader`, `Toast` in `web/src/components/` (lucide-react for icons).
- **Depends on:** T1.1
- **Done when:**
  - Opening http://localhost:5173 while signed out goes to `/login`, which shows Alice, Bob and Carol with their hints.
  - Clicking Alice shows the header with Alice's avatar; "Switch user" goes back to `/login`.
  - Calling `GET /api/users` without a token returns 401 with the standard error shape.
  - Running `npm run seed` twice creates no duplicates.
  - The app's colors and fonts come from the tokens file (no raw hex values in components), and `/login` matches `design/screens/m1-users-session/user-switcher.png`.
- **Tests:** `shared/src/access.test.ts` (every row of the 02 Access rules table); `api/test/session.test.ts` (valid user → token; unknown user → 400; bad/missing token → 401).

### [ ] T1.3 Documents API
- **Read only:** 02 Table: Documents, Document content format, Access rules · 03 Conventions, M2 - Documents, M3 - Documents list (scope=owned only) · 01 Request flow: HTTP
- **Goal:** Create, read, list own, rename, save content with a version check, and delete documents through the API, with access enforced on the server.
- **Builds:** `shared/src/editor.ts` (`editorExtensions`, `MAX_CONTENT_BYTES`), document schemas in `shared/src/schemas.ts`; `api/src/repos/documents.ts`, `services/access.ts` (`getRole` – owner only for now; Shares come in T2.1), `services/content.ts` (`validateContent`: `getSchema(editorExtensions)` + `Node.fromJSON` + link protocol check + size); `routes/documents.ts` (`POST`, `GET /:docId`, `PATCH /:docId`, `DELETE /:docId`, `GET ?scope=owned&q=`).
- **Depends on:** T1.2
- **Done when:**
  - As Alice (via curl or the test), creating a doc returns 201 with version 1; it appears in `GET /api/documents?scope=owned`.
  - Saving content with an old `baseVersion` returns 409 with the conflict message.
  - Bob gets 404 on Alice's unshared doc and on deleting it.
  - Content with a `javascript:` link or an unknown node type returns 400; content over 350 KB returns 413.
- **Tests:** start `api/test/access.test.ts`: owner can create/read/rename/save/delete; stranger gets 404 on read/save/rename/delete; 409 on stale version; 400/413 content cases.

### [ ] T1.4 Documents list and editor screens
- **Read only:** 04 General rules, M2 - Documents, M3 - Documents list · 03 M2 - Documents, M3 - Documents list · 02 Document content format · 08 How to build it in code, Layout patterns, M2 - Documents, M3 - Documents list · pic design/screens/m2-documents/editor.png · pic design/screens/m2-documents/editor-save-states.png · pic design/screens/m3-documents-list/documents.png · pic design/screens/m3-documents-list/documents-empty.png
- **Goal:** Users create, open, format, autosave, rename, search and delete their documents in the browser.
- **Builds:** `DocumentsPage.tsx` (both tabs; "Shared with me" calls `scope=shared`, which returns an empty list until T2.1 – show the empty state), search, delete confirm; `EditorPage.tsx` with TipTap (`editorExtensions` + Placeholder), `Toolbar.tsx` (all buttons in 04 M2), `SaveStatus.tsx`, autosave (1 s idle, one save in flight, retries, 409 banner), title editing, `beforeunload` guard, 404 page.
  - API: make `scope=shared` return `{ documents: [] }` for now (T2.1 fills it).
- **Depends on:** T1.3
- **Done when:**
  - As Alice: **+ New document** opens the editor; typing a heading, a bulleted list and bold/italic/underline text shows "Saving…" then "Saved".
  - After a page refresh the document reopens with all its formatting.
  - Renaming the title shows the new name in the list; the list is newest first and the search box filters it.
  - Deleting from the ⋯ menu asks for confirmation and removes the row.
  - With the API stopped, typing shows "Save failed – retrying", and the text is still there once the API is back and the save succeeds.
- **Tests:** none (covered by the API tests and the E2E test in T4.1).

### [ ] T1.5 Phase 1 check
- **Read only:** 05 Phase 1: Core editor · 07 9. Extra checks · 04 General rules
- **Goal:** Make sure phase 1 works end to end, locally and on the live URL.
- **Depends on:** T1.4
- **Done when:**
  - `npm test` passes.
  - Merged to `main`; Amplify deployed; `npm run deploy:api` done; `npm run seed -- --aws` done.
  - On the live URL, Alice creates, formats, refreshes, renames and deletes a document.
  - No errors in the browser console on `/login`, `/` and `/d/:docId`.
  - `spec/progress.md` phase 1 notes squashed into a short summary.

## Phase 2: Import and sharing - all required features work on the live URL (target ~3 h, checkpoint)

### [ ] T2.1 Sharing
- **Read only:** 02 Table: Shares, Access rules · 03 M5 - Sharing, M3 - Documents list (scope=shared) · 04 M5 - Sharing, M2 - Documents (top bar, viewer) · 01 Request flow: HTTP · 08 M5 - Sharing · pic design/screens/m5-sharing/share-dialog.png · pic design/screens/m5-sharing/editor-editor-role.png · pic design/screens/m5-sharing/editor-view-only.png
- **Goal:** Owners share documents as Viewer or Editor, manage access, and shared users see and use the document with the right limits.
- **Builds:** `api/src/repos/shares.ts`; `services/access.ts getRole` now reads Shares; `routes/shares.ts` (`GET`, `PUT`, `DELETE /:userId`); `GET ?scope=shared` (GSI `byUser` + BatchGet + sort); DELETE document also deletes its shares; `ShareDialog.tsx`; editor top bar (role badge, "Owned by …", Share button for owner only, title read-only for non-owners, toolbar hidden + `editable: false` for viewers); role badges in the list.
- **Depends on:** T1.4
- **Done when:**
  - As Alice, sharing the Welcome doc with `bob@ajaia.test` as Editor shows Bob in "People with access"; changing him to Viewer and back works.
  - As Bob, the doc appears under **Shared with me** with an "Editor" badge; he can edit the text but the title is not editable and there is no Share button or Delete.
  - As Carol (Viewer), the doc opens read-only with "View only" and no toolbar.
  - After Alice removes Carol, the doc disappears from Carol's list and opening its URL shows "Document not found or you don't have access."
  - Sharing with an unknown email or with Alice's own email shows the right error under the input.
- **Tests:** complete `api/test/access.test.ts`: the full matrix owner / editor / viewer / stranger × read, save content, rename, share, delete (expected 200/403/404 as in 02 Access rules); remove access → 404; share with unknown/own email → 400; re-share updates the role without a duplicate.

### [ ] T2.2 File import
- **Read only:** 04 M4 - File import · 03 M4 - Import · 02 Document content format · 01 Security · 08 M4 - File import · pic design/screens/m4-file-import/import-button-importing.png · pic design/screens/m4-file-import/import-button-errors.png
- **Goal:** Users import `.txt`, `.md`, `.docx` and `.html` files (≤ 5 MB) as new editable documents with formatting kept.
- **Builds:** `web/src/import/convert.ts` (`fileToHtml`, `htmlToDoc`; libs `marked`, `mammoth`, `dompurify`, `@tiptap/html`), `ImportButton.tsx` with helper text and errors; `POST /api/documents/import` in `routes/documents.ts` (reuses `validateContent`); sample files in `api/test/fixtures/` and `web/src/import/fixtures/` (`sample.txt`, `sample.md`, `sample.docx`, `sample.html`, `evil.html` with `<script>`, `onerror` and a `javascript:` link).
- **Depends on:** T1.4
- **Done when:**
  - Importing `sample.md` opens a new doc titled "sample" with its headings, bold text and lists as real formatting.
  - Importing `sample.docx` keeps headings, bold/italic and lists; images are silently dropped.
  - Importing a `.pdf` or a 6 MB file shows the matching error, and no document is created.
  - Importing `evil.html` produces a doc with no script and no `javascript:` link.
  - The Import button shows "Supports .txt, .md, .docx, .html — up to 5 MB".
- **Tests:** `web/src/import/convert.test.ts` (jsdom: each fixture → expected node types; evil.html → no script/unsafe link); `api/test/import.test.ts` (valid JSON → 201 owned by caller; unknown node type → 400; `javascript:` href → 400; > 350 KB → 413; no token → 401).

### [ ] T2.3 Phase 2 check and checkpoint
- **Read only:** 05 Phase 2: Import and sharing · 07 9. Extra checks · 06 Open Tech Questions (#8)
- **Goal:** Make sure all required features work on the live URL, then decide on phase 3.
- **Depends on:** T2.1, T2.2
- **Done when:**
  - `npm test` passes; deployed to live; live seed re-run if needed.
  - On the live URL, in two browsers (one normal, one private window): Alice shares with Bob (Editor) and Carol (Viewer); each sees the right list, badges and limits; Alice imports a `.docx`.
  - Run the `backend-security-audit` and `frontend-qa-audit` skills **only if** they can run without subagents (see 07 section 9); otherwise do the manual checklist in 07 section 9.
  - **Checkpoint:** note the hours spent in `spec/progress.md`. If more than ~3.5 h, skip phase 3 (the HTTP autosave + 409 banner stays as the conflict answer) and go to phase 4. Record the decision in `spec/00-spec-handover.md`.

## Phase 3: Live editing - two people edit the same document at the same time (target ~5 h, time-boxed)

### [ ] T3.1 Live editing backend
- **Read only:** 01 Request flow: live editing, Background jobs, Environment variables, Deployment · 02 Table: DocUpdates, Table: Connections, Access rules · 03 M6 - Live editing (HTTP), M6 - Live editing (WebSocket), AWS API Gateway Management API, Amazon DynamoDB
- **Goal:** The server accepts WebSocket connections, checks access, relays and stores Yjs updates, and serves the merged state, both on AWS and locally.
- **Builds:** `api/src/repos/docUpdates.ts` (`append`, `loadMerged`, `compact`), `repos/connections.ts`; `services/yjs.ts` (`seedFromJson`, `mergeUpdates`, `toJsonSnapshot` using `y-prosemirror` + `getSchema(editorExtensions)`); `ws/handlers.ts` (`onConnect`, `onDisconnect`, `onMessage`), `ws/broadcaster.ts` (`Broadcaster`, `ApiGatewayBroadcaster`), `ws/lambda.ts`, `ws/local.ts` (`ws` server :3002 + `LocalBroadcaster`) wired into `scripts/dev.ts`; `routes/live.ts` (`GET /:docId/live-state`); `DELETE /shares/:userId` closes the removed user's connections; `template.yaml`: WebSocket API with `$connect`, `$disconnect`, `$default` routes, 3 functions, `execute-api:ManageConnections` permission, `WS_CALLBACK_URL`, output `WebSocketUrl`; `build-api.mjs` also bundles `ws`.
- **Depends on:** T2.3 (and the checkpoint said "go")
- **Done when:**
  - Locally, two terminal clients (`npx wscat -c "ws://localhost:3002?docId=doc_welcome&token=…"`) as Alice and Bob: a message `{"type":"hello"}` from one arrives at the other.
  - Connecting as a user with no access is refused; Carol (viewer) connects, but her `update` messages are not stored or relayed.
  - `GET /api/documents/doc_welcome/live-state` as Bob returns a base64 state; calling it twice creates only one `seed` row.
  - After both clients disconnect, `DocUpdates` for the doc has one `compacted` row and `Documents.content` matches the merged text.
  - After `npm run deploy:api`, `wscat` against the live `WebSocketUrl` connects as Alice.
- **Tests:** `api/test/realtime.test.ts` with a fake `Broadcaster`: stranger connect refused; viewer `update` dropped (not stored, not sent); editor `update` stored + sent to others but not the sender; `awareness` relayed and not stored; compaction merges rows and keeps updates added during it; removing a share closes that user's connection.

### [ ] T3.2 Live editing in the editor
- **Read only:** 04 M6 - Live editing · 03 M6 - Live editing (WebSocket), M6 - Live editing (HTTP) · 02 Document content format · 01 Request flow: live editing · 08 M6 - Live editing · pic design/screens/m6-live-editing/editor-live.png · pic design/screens/m6-live-editing/editor-offline.png
- **Goal:** The editor uses Yjs over the WebSocket so people see each other's edits, cursors and presence live.
- **Builds:** `web/src/live/useLiveDoc.ts` (Y.Doc, `y-protocols/awareness`, WebSocket with reconnect back-off, open → `GET /live-state` → apply; local updates sent unless they came from the socket; `hello` on connect), editor switched to Collaboration + CollaborationCaret (`undoRedo: false` in StarterKit), HTTP content autosave turned off in live mode (title rename stays HTTP), `PresenceBar.tsx`, live status, viewer banner, "access removed" page; `VITE_WS_URL` in Amplify env + `web/.env.local`.
- **Depends on:** T3.1
- **Done when:**
  - Locally, Alice and Bob (two browsers) open the Welcome doc: each sees the other's avatar, typing appears in the other window within a second, and Bob's cursor shows his name in green.
  - Carol (viewer) sees the changes live but can't type; she appears in the presence bar.
  - Stopping the ws server shows "Reconnecting…"; starting it again returns to "● Live" and no text is lost.
  - Refreshing after both close shows the latest text; the documents list shows the new "Edited" time.
  - Undo (Ctrl+Z) only undoes your own changes.
- **Tests:** none here (realtime rules are tested in T3.1; the browser flow in T4.1).

### [ ] T3.3 Phase 3 check
- **Read only:** 05 Phase 3: Live editing · 07 9. Extra checks
- **Goal:** Make sure live editing works on the live URL and didn't break phase 1–2 flows.
- **Depends on:** T3.2
- **Done when:**
  - `npm test` passes; backend and Amplify deployed with `VITE_WS_URL`.
  - On the live URL, two browsers edit the Welcome doc live; the viewer sees changes; removing Bob while he's in the doc shows him "Your access to this document was removed."
  - Import, share, rename and delete still work on the live URL.
  - No console errors; CloudWatch logs of the ws functions show no unhandled errors.

## Phase 4: Ship - tests, docs and the submission folder (target ≤ 6 h)

### [ ] T4.1 Browser end-to-end test
- **Read only:** 04 M1 - Users & session, M3 - Documents list, M5 - Sharing · 07 8. Tests
- **Goal:** One Playwright test proves the main flow: create, format, share, and the other user sees it.
- **Builds:** `playwright.config.ts` (starts `npm run dev` with `webServer`, base URL :5173, Chromium only), `e2e/share-flow.spec.ts`: Alice creates "E2E doc", types bold text, shares with Bob as Editor → switch to Bob → "Shared with me" shows "E2E doc" with "Editor" badge → opens it and sees the bold text. If phase 3 shipped, add a second test with two browser contexts typing live.
- **Depends on:** T2.3 (and T3.3 if phase 3 shipped)
- **Done when:**
  - `npm run test:e2e` passes locally twice in a row (no flaky waits; uses role/label selectors).
- **Tests:** this task is the test.

### [ ] T4.2 Submission documents
- **Read only:** 01 The big picture, Deployment, Environments · 06 Open Tech Questions · 07 10. Don't
- **Goal:** Write every document the reviewers need, honest about what works and what doesn't.
- **Builds:**
  - `README.md`: live URL; seeded users table and what each shows; local setup (`npm install`, `npm run dev`; Node 22+; no Docker); tests (`npm test`, `npm run test:e2e`); deploy steps; supported import types and limits; known limits (token in WebSocket address, local data resets on restart).
  - `ARCHITECTURE.md`: diagram from 01, data model summary, access rules, what was prioritized and why, deliberate cuts (from requirements/02 "Out of scope"), the live-editing decision and fallback.
  - `AI_WORKFLOW.md`: a skeleton with headings (tools used, where AI sped things up, what was changed or rejected, how it was verified), prefilled with facts from `spec/progress.md`. **The user fills in their own words**; Claude must not invent experiences.
  - `SUBMISSION.md`: exact file list; what works; what is incomplete; what to build next in 2–4 hours; links (live URL, repo, video).
  - `VIDEO_URL.txt` (placeholder until the user records), `screenshots/` (list, editor, share dialog, live editing).
- **Depends on:** T2.3 (and T3.3 if phase 3 shipped)
- **Done when:**
  - Following only the README on a fresh clone, `npm install && npm run dev` works.
  - Every claim in SUBMISSION.md "what works" was checked on the live URL.
  - AI_WORKFLOW.md has no invented statements; the user has reviewed it.
- **Tests:** none.

### [ ] T4.3 Final check
- **Read only:** 05 Phase 4: Ship · 07 9. Extra checks · requirements/02-final-requirements.md section 9 (Submission package)
- **Goal:** Make sure the submission is complete and works for a reviewer who has never seen it.
- **Depends on:** T4.1, T4.2
- **Done when:**
  - `npm test` and `npm run test:e2e` pass.
  - In a fresh private window, the live URL works for Alice, Bob and Carol with the seed data (re-seed if reviewers' changes are expected).
  - The Drive folder has: code zip + repo link, README.md, ARCHITECTURE.md, AI_WORKFLOW.md, SUBMISSION.md, VIDEO_URL.txt with the real link, screenshots.
  - The repo has no secrets (`git log -p | Select-String JWT_SECRET` finds only the variable name).

## Coverage
| Requirement module | Tasks |
|---|---|
| M1 Users & session | T1.2 |
| M2 Documents (create, rename, edit, save, delete) | T1.3, T1.4 |
| M3 Documents list | T1.3, T1.4, T2.1 |
| M4 File import | T2.2 |
| M5 Sharing | T2.1 |
| M6 Real-time co-editing | T3.1, T3.2, T3.3 |
| M7 Delivery & quality (validation, infra, deploy, tests, docs) | T1.1, T1.5, T2.3, T3.3, T4.1, T4.2, T4.3 |
| Requirements §6 Tests: 1 access rules | T1.3, T2.1 |
| Requirements §6 Tests: 2 import | T2.2 |
| Requirements §6 Tests: 3 realtime permissions | T3.1 |
| Requirements §6 Tests: 4 browser E2E | T4.1 |

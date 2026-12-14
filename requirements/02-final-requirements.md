# 02 – Final Requirements

Project: **Ajaia Docs** (working name) – a small collaborative document editor, built as the
Ajaia "AI-Native Full Stack Developer" take-home. Time box: **4–6 hours**.

Stack: React (Vite) + TipTap on **AWS Amplify Hosting** · Node/Express on **AWS Lambda** (HTTP API)
· **API Gateway WebSocket API** + Lambda + **Yjs** for live editing · **DynamoDB** · **AWS SAM** for infra.
Local: `npm run dev` with **dynalite** (no Docker).

---

## 1. Users and roles

Seeded users (no passwords; pick from a user switcher):

| User | Email | Purpose in demo |
|---|---|---|
| Alice | alice@ajaia.test | Owns the sample "Welcome" document |
| Bob | bob@ajaia.test | Editor on Alice's doc |
| Carol | carol@ajaia.test | Viewer on Alice's doc |

Picking a user gives a signed token (JWT). Every HTTP and WebSocket request checks it.

### Access table (enforced on the server)

| Action | Owner | Editor | Viewer | No access |
|---|---|---|---|---|
| See doc in list | ✅ My documents | ✅ Shared with me | ✅ Shared with me | ❌ |
| Open / read | ✅ | ✅ | ✅ (read-only) | ❌ 404 |
| Edit content (save or live) | ✅ | ✅ | ❌ dropped | ❌ |
| Rename | ✅ | ❌ | ❌ | ❌ |
| Share / change role / remove access | ✅ | ❌ | ❌ | ❌ |
| Delete | ✅ | ❌ | ❌ | ❌ |
| Join live session | ✅ | ✅ | ✅ (receive only) | ❌ refused |

---

## 2. Modules

### M1 – Users & session
- User switcher screen with the 3 seeded users; the current user is shown in the header and can be switched.
- `POST /api/session` → returns a JWT for the chosen seeded user. Unknown user → 400.
- Auth middleware on all `/api/*` routes; a missing or invalid token → 401.

### M2 – Documents (create, rename, edit, save, reopen, delete)
- Create a blank document ("Untitled document") → opens the editor.
- Rename via the title field at the top of the editor (owner only). Rules: trimmed, 1–200 characters.
- Editor = TipTap with toolbar: **Bold, Italic, Underline, Strikethrough, Headings (H1–H3), Bulleted list, Numbered list, Inline code / code block, Link, Align left/center/right, Undo/Redo.**
- Links: only `http`, `https` and `mailto` allowed.
- Autosave ~1s after typing stops; status shows `Saving… / Saved / Save failed – retrying`. Warn before leaving the page if a save is pending.
- Content is stored as TipTap JSON (keeps formatting) and reopens exactly the same.
- Every save carries a **version number**. If the version on the server is newer → 409 "This document changed – reload." (This is the safety net if live editing is cut.)
- Delete: owner only, with a confirm box; also removes the doc's shares.
- Size guard: content must fit DynamoDB's 400 KB item limit → clear error if too big.

### M3 – Documents list (home)
- Two tabs: **My documents** and **Shared with me**.
- Each row: title, owner name, your role badge (Owner / Editor / Viewer), "edited X ago".
- Sorted by last edited (newest first); search box filters by title.
- Empty states for each tab ("No documents yet – create one or import a file").

### M4 – File import
- "Import file" button. The label says what it accepts: **".txt, .md, .docx, .html – up to 5 MB"**.
- Conversion happens **in the browser**: `.txt` → paragraphs; `.md` → Markdown parser; `.docx` → `mammoth`; `.html` → as-is.
- The result is sent to `POST /api/documents/import`. The server **sanitizes** the HTML (removes scripts, event handlers and unsafe links), checks the size, and creates a new doc owned by the uploader. Title = file name without the extension.
- Errors: wrong type, over 5 MB, empty file, corrupt `.docx`, result too large → each gets a clear message. Images inside `.docx` and complex layouts are dropped (this is said in the README).

### M5 – Sharing
- "Share" button (owner only) opens a dialog:
  - Enter or pick a seeded user's email + choose **Viewer** or **Editor** → Add.
  - List of people with access: change role, or remove access.
- Rules: the email must be a known user; you can't share with yourself; sharing an existing user again updates their role.
- Removing access: the doc leaves their list; their next request or connect is refused. Closing their live socket is a nice-to-have.

### M6 – Real-time co-editing (time-boxed, see Phases)
- API Gateway WebSocket API: `$connect` (checks token + doc role), `$disconnect`, `message` (relays Yjs updates and presence).
- Yjs + TipTap Collaboration extensions; Yjs state saved per document in DynamoDB, plus a JSON snapshot for normal loading and the list.
- Viewer updates are **dropped on the server**.
- Presence: avatars of the people who have the doc open, named colored cursors, connection status (`Live / Reconnecting… / Offline`).
- `Connections` table with a TTL (automatic expiry) so stale rows clear themselves.
- The first load of a big document goes over HTTP (WebSocket messages max out at 128 KB).
- Locally: a Node `ws` server calls the same handler code.

### M7 – Delivery & quality
- Validation of all inputs on the server (e.g. with `zod`, a library that checks the shape of data); consistent JSON error format `{ error: { code, message } }`.
- Frontend shows friendly error toasts and per-screen error states (401 → back to user switcher; 404 → "Document not found or no access").
- `template.yaml` (SAM): HTTP API + Express Lambda, WebSocket API + Lambdas, DynamoDB tables (Documents, Shares with a GSI (an extra index) by userId, Connections with TTL).
- Amplify Hosting for the frontend, with env vars for the API and WebSocket addresses; CORS limited to the Amplify domain + localhost.
- JWT secret kept in Lambda env / SSM, not in git.
- Seed script that is safe to run again, for local and AWS.

---

## 3. Data model (DynamoDB)

| Table | Keys | Fields |
|---|---|---|
| `Documents` | PK `docId` | title, ownerId, content (TipTap JSON), yState (binary, M6), version, createdAt, updatedAt |
| `Shares` | PK `docId`, SK `userId` | role (`viewer`/`editor`), createdAt · **GSI** `userId` → "shared with me" |
| `Connections` (M6) | PK `connectionId` | docId, userId, role, ttl · GSI `docId` → who to broadcast to |

"My documents" needs a GSI on `Documents.ownerId`. Users are a fixed seed list (in code or a small `Users` table).

---

## 4. API (HTTP)

| Method & path | Who | Purpose |
|---|---|---|
| `POST /api/session` | anyone | Pick seeded user → JWT |
| `GET /api/users` | signed in | Seeded users (for the share dialog) |
| `GET /api/documents?scope=owned\|shared` | signed in | Lists |
| `POST /api/documents` | signed in | Create blank doc |
| `POST /api/documents/import` | signed in | Create doc from converted HTML |
| `GET /api/documents/:id` | any role | Load doc + your role |
| `PATCH /api/documents/:id` | owner (title), owner/editor (content) | Rename / save with version |
| `DELETE /api/documents/:id` | owner | Delete |
| `GET /api/documents/:id/shares` | owner | Who has access |
| `PUT /api/documents/:id/shares` | owner | Add or update `{ email, role }` |
| `DELETE /api/documents/:id/shares/:userId` | owner | Remove access |

---

## 5. Alerts and messages (user-facing)

- Save status in the editor header; "Save failed" with automatic retry.
- 409 conflict banner: "This document was changed by someone else. Reload to see the latest."
- "View only" badge for viewers; toolbar hidden.
- Import errors (type, size, empty, corrupt, too large).
- Share errors (unknown email, self-share).
- Live status: Live / Reconnecting… / Offline.

---

## 6. Tests (in priority order; cut from the end if short on time)

1. **Access rules (API)** – Vitest + Supertest against Express with dynalite: owner/editor/viewer/stranger × read/edit/rename/share/delete. *This is the main "meaningful test".*
2. **Import** – converter functions with sample `.txt/.md/.docx/.html`; server sanitizer removes `<script>`, `onerror=`, `javascript:` links; bad type/size rejected.
3. **Realtime permissions** – WebSocket handlers: stranger can't connect; viewer updates are dropped; editor updates are broadcast.
4. **Browser E2E** – Playwright: Alice creates and formats a doc, shares it with Bob, Bob sees it under "Shared with me".

---

## 7. Phases (build order)

| Phase | Hours (approx.) | Content | Done when |
|---|---|---|---|
| P1 Foundation | 0 – 0.75 | Repo, Express + React skeleton, dynalite, seed, JWT user switcher | Can pick Alice and see an empty list |
| P2 Core docs | 0.75 – 2 | M2 + M3 (editor, autosave with version, list, rename, delete) | Create, format, refresh: everything still there |
| P3 Import + Sharing | 2 – 3 | M4 + M5 + access-rule tests | Bob sees Alice's doc as Editor; Carol read-only; test 1 passes |
| P4 Deploy core | ~3 | SAM deploy + Amplify; seed on AWS | Live URL works for the full core flow |
| **Checkpoint (~3h)** | | If core isn't deployed and solid → skip M6, keep the 409 safety net | |
| P5 Real-time | 3 – 5 | M6 + realtime tests | Two browsers edit live; viewer can't change the doc |
| P6 Docs & video | last 45–60 min | README, ARCHITECTURE, AI_WORKFLOW, SUBMISSION, VIDEO_URL, screenshots | Drive folder complete |

---

## 8. Out of scope (deliberate cuts, to explain in ARCHITECTURE.md)

- Real authentication (passwords, OAuth) – replaced by seeded users + JWT.
- File attachments / keeping original uploaded files (no S3).
- Images, tables and comments in the editor.
- Version history, export to PDF/MD, share links, public docs.
- Editors re-sharing, renaming or deleting.
- Offline editing, mobile-first layout (desktop-first; should still be usable on a tablet).

---

## 9. Submission package (Google Drive folder)

- Source code (zip or repo link)
- `README.md` – live URL, seeded users, local setup (`npm install`, `npm run dev`), supported file types, tests
- `ARCHITECTURE.md` – diagram, data model, priorities and tradeoffs
- `AI_WORKFLOW.md` – tools, where AI sped things up, what was changed or rejected, how it was verified
- `SUBMISSION.md` – exact contents; what works / incomplete / next 2–4 hours
- `VIDEO_URL.txt` – Loom or unlisted YouTube link (3–5 min)
- Screenshots or a GIF of the sharing + live editing flow

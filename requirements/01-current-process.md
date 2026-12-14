# 01 – Current Process (what the assignment asks for)

> DRAFT, written from your thread. Please correct anything wrong.

## Short summary

- **Client:** Ajaia (hiring for an "AI-Native Full Stack Developer").
- **What they want:** a small web app like a very simple Google Docs.
- **Real goal (the business problem):** this is a test. Ajaia wants to see *how you think*:
  what you choose to build, what you choose to skip, and how clearly you explain it.
  A small, polished app beats a big, half-working one.
- **Time box:** 4–6 hours of work. Stop at the limit and submit.
- **No paid services** may be needed by the reviewers.

## The stages (the user's journey + the delivery work)

```
 [1. Sign in / pick user]
          |
          v
 [2. Create & edit document]  <---->  [3. Upload a file]
          |
          v
 [4. Share with another user]
          |
          v
 [5. Save & reopen (persistence)]   (runs in the background for all stages)

 ---------------------------------------------------------------
 [6. Ship it: deploy, tests, README, notes, video, Drive folder]
```

### Stage 1 – Sign in / pick a user
- There must be more than one user, so sharing can be shown.
- Allowed: seeded (pre-made) accounts, mocked (fake) login, or a light login screen.
- Reviewers need the test account details.

### Stage 2 – Create and edit a document
- Create a new document.
- Rename a document.
- Edit the content in the browser.
- Save and reopen it.
- Formatting needed: **bold**, *italic*, underline, headings (or text size), bulleted or numbered lists.
- It should "feel usable and coherent" – not a copy of Google Docs.

### Stage 3 – Upload a file
- At least one kind of file upload that makes sense for the product. Examples given:
  - Upload `.txt`, `.md` or `.docx` → becomes a new editable document.
  - Attach a file to a document.
  - Import a file's content into an existing draft.
- If only some file types work, say so clearly in the app and in the README.

### Stage 4 – Share a document
- Every document has an **owner**.
- The owner can give another user access.
- The document list must clearly show "Owned by me" vs "Shared with me".
- Does not need to be enterprise-grade.

### Stage 5 – Save data (persistence)
- Documents stay after a page refresh.
- Formatting is kept.
- Sharing is saved, so it can be demonstrated.
- Any storage is fine: SQLite, Postgres, Supabase, or a documented local file store.

### Stage 6 – Ship it (delivery)
- Clear setup and run steps (README.md).
- A live URL the reviewers can open and test.
- Basic validation (checking input) and error handling.
- At least one **meaningful** automated test.
- Short architecture note: what was prioritized and why.
- AI workflow note: which AI tools, where they helped, what AI output was changed or rejected, how it was checked.
- 3–5 minute walkthrough video (Loom or unlisted YouTube), link in a text file.
- `SUBMISSION.md` listing exactly what is included.
- Screenshots or GIF if setup needs extra steps.
- Everything in one Google Drive folder.
- If something is partial: say what works, what is incomplete, and what you'd build next in 2–4 more hours.

### Optional stretch (only if core is done)
- Live "who is here" indicators, comments/suggestions, version history,
  export to PDF/Markdown, roles beyond basic access (e.g. viewer vs editor).

## Round 1 answers (Big picture)

| Question | Answer |
|---|---|
| Tech stack | React (frontend) + Node/Express (backend) |
| Hosting for live demo | AWS Amplify (frontend) + AWS Lambda (backend) |
| Login for reviewers | Seeded users + user switcher (no password) |
| Stretch feature | Viewer vs Editor roles when sharing |

**What this means for the software**
- Two parts: a React app (built with Vite) hosted on Amplify, and an Express API wrapped to run inside Lambda (for example with `serverless-http`, a small adapter that lets Express run on Lambda).
- Lambda has **no lasting local disk**, so a SQLite file will not survive. We need a hosted database (decided in the Persistence round).
- Login = pick a seeded user (e.g. Alice, Bob, Carol). The backend still checks *who* is calling on every request, so access rules are real, not just hidden buttons.
- Sharing will store a role per person: `viewer` or `editor`. The owner is always full access.
- Frontend and API live on different addresses, so CORS (the browser rule that controls which sites may call the API) must be set up.

## Round 2 answers (Stage 2 – Create & edit)

| Question | Answer |
|---|---|
| Editor library | TipTap |
| Saving | Autosave (~1s after typing stops) + status "Saving… / Saved / Save failed" |
| Extra toolbar tools | Undo/Redo, Strikethrough + inline code / code block, Links, Text alignment |
| Documents list | Owned / Shared tabs, sort by last edited, delete (owner, with confirm), search by title |

**What this means for the software**
- Store content as **TipTap JSON** (a structured tree of the document). It keeps all formatting exactly and is safe to re-render. HTML can be produced from it when needed.
- Autosave uses a "debounce" (wait until typing pauses) and sends a `PATCH` to the API. If saving fails, show the error and retry; never silently lose text.
- Warn the user before leaving the page if there are unsaved changes.
- Links must be checked so only `http(s)` and `mailto` links are allowed (stops harmful `javascript:` links).
- Documents list needs: title, owner name, last edited time, and a badge "Owner" / "Editor" / "Viewer".
- Delete is owner-only and enforced on the server, not just hidden in the UI.

## Round 3 answers (Stage 3 – Upload, Stage 5 – Persistence)

| Question | Answer |
|---|---|
| Upload behavior | Import a file as a **new editable document** |
| File types | `.txt`, `.md`, `.docx`, `.html` |
| Database | DynamoDB (AWS always-free tier) |
| Size limit | 5 MB chosen – **see correction below** |

**Correction on size limit:** when a file goes through API Gateway to Lambda, it is base64-encoded (turned into text), which makes it about 33% bigger. A 5 MB file becomes ~6.7 MB, which is over Lambda's 6 MB limit. So the safe limit is **4 MB**. (Recorded as a question to confirm in `06-remaining-questions.md`.)

**What this means for the software**
- Import runs on the server: file → HTML (`.txt` = paragraphs, `.md` via a Markdown parser, `.docx` via `mammoth`, `.html` as-is) → **sanitized** (all scripts and unsafe tags removed) → TipTap JSON → saved as a new document owned by the uploader.
- Title of the new doc = file name without the extension.
- Check both the file extension and the size on the client **and** the server. Clear error messages, e.g. "Only .txt, .md, .docx and .html files up to 4 MB are supported."
- The upload button text itself states the supported types (the brief requires this in the UI).
- No file storage (S3) needed, because the original file is not kept.
- DynamoDB design (one table or two):
  - `Documents`: id, title, ownerId, content (JSON), createdAt, updatedAt.
  - `Shares` / access items: docId, userId, role (`viewer`/`editor`), plus an index by userId to answer "shared with me" fast.
  - DynamoDB items max out at **400 KB**, so very large documents must be rejected with a clear message.
- For local development, use DynamoDB Local (a free copy that runs on your laptop) so reviewers can run it without an AWS account.

## Round 4 answers (Stage 4 – Sharing, set 1)

| Question | Answer |
|---|---|
| How to share | Share dialog: type/pick a user's email, choose Viewer or Editor |
| Owner can manage | Change role, remove access, see who has access |
| Editor can | Edit content only (no rename, no re-share, no delete) |
| Two people editing at once | **Real-time co-editing** |

**What this means for the software**
- Permission table (enforced on the server for every request):

  | Action | Owner | Editor | Viewer |
  |---|---|---|---|
  | Open / read | ✅ | ✅ | ✅ |
  | Edit content | ✅ | ✅ | ❌ |
  | Rename | ✅ | ❌ | ❌ |
  | Share / change role / remove | ✅ | ❌ | ❌ |
  | Delete | ✅ | ❌ | ❌ |

- Share dialog checks: email must belong to a seeded user; cannot share with yourself; sharing again updates the role (no duplicates).
- Removing access makes the doc vanish from that user's "Shared with me" list, and their next request gets "403 – no access".
- A user with no access gets "404 / no access", never the content.
- **Real-time co-editing is the biggest risk in the whole project.** Lambda can't hold a live connection by itself, so this needs extra pieces (see set 2 below).

## Round 5 answers (Stage 4 – Sharing, set 2: real-time)

| Question | Answer |
|---|---|
| How to build live co-editing | AWS API Gateway WebSocket API + Lambda + Yjs, state in DynamoDB |
| Fallback | Core first. If live editing isn't solid ~3 hours in, ship "version check + warn" and explain it |
| Presence signs | Avatars of active users, named colored cursors, connection status |
| Viewer experience | Read-only editor that still sees live updates, "View only" badge |

**What this means for the software**
- **Build order matters:** core (users, CRUD, editor, autosave, import, sharing) must be finished and deployed *before* real-time work starts.
- Even the core autosave should send a version number, so "version check + warn" exists as the safety net if real-time is cut.
- WebSocket `$connect` must check the user's token **and** their role on that document. Not allowed → connection refused.
- Edits arriving from a Viewer are **dropped on the server**, not only blocked in the UI.
- DynamoDB gets a `Connections` table: connectionId, docId, userId (with a TTL so stale rows clean up by themselves).
- Store the Yjs document state (binary) per document, plus a TipTap JSON snapshot for normal loading, import and the document list.
- API Gateway WebSocket messages max out at 128 KB (32 KB per frame). The first sync of a big document may need to load over normal HTTP instead of through the socket.
- Who is calling is proven by a small signed token (JWT) handed out when you pick a seeded user. Every HTTP and WebSocket request checks it.
- If access is removed while someone is connected, their socket should be closed (nice-to-have; at least the next connect/save is refused).

## Round 6 answers (Stage 6 – Ship it)

| Question | Answer |
|---|---|
| Automated tests | API access-rule tests, file import tests, realtime permission test, browser end-to-end (Playwright) |
| Infra / deploy | AWS SAM template for the backend; Amplify Hosting for the frontend |
| Local run for reviewers | "We will deploy it and give them the link" – **see note below** |
| Written docs | README.md, ARCHITECTURE.md, AI_WORKFLOW.md, SUBMISSION.md + VIDEO_URL.txt |

**Note on local run:** the brief asks for "Clear instructions for how to run the project locally" and a README with local setup steps. So even if reviewers mostly use the live link, the README must still have working local steps. (Asked in the gap round.)

**What this means for the software**
- Tests use Vitest (test runner) + Supertest (sends fake HTTP requests to Express). The access-rule test is the "meaningful test" the brief asks for and must come first.
- Four kinds of tests is a lot for 4–6 hours. They need a priority order (asked in the gap round).
- `template.yaml` (SAM) describes: HTTP API + Express Lambda, WebSocket API + its Lambdas, DynamoDB tables. One `sam deploy` sets it all up.
- Frontend reads the API and WebSocket addresses from environment variables set in Amplify.
- Secrets (the JWT signing key) live in Lambda environment settings / SSM, never in the code.

## Round 7 answers (Gap round)

| Question | Answer |
|---|---|
| Local run | No Docker or other heavy tools. Just start the Node servers; find a light way to have DynamoDB locally for testing |
| Seed data | 3 users (Alice, Bob, Carol) + sample docs: Alice's "Welcome" doc shared with Bob (Editor) and Carol (Viewer) |
| Import size limit | Keep 5 MB; **convert the file in the browser**, send only the result to the server |
| Test order if time is short | Access rules → import → realtime → browser E2E (cut from the end) |

**What this means for the software**
- Local DynamoDB without Docker or Java: use **`dynalite`**, a small npm package that copies DynamoDB's API in pure Node. `npm run dev` starts dynalite + the API + the WebSocket server + the frontend together. The app code stays the same; only the database address changes.
- The WebSocket part runs locally as a small Node `ws` server that calls the **same handler functions** the Lambdas use, so local and AWS behave the same.
- File conversion (`.txt`/`.md`/`.docx`/`.html` → HTML) runs in the browser. The **server still cleans (sanitizes) the HTML** and checks the size, because the browser can't be trusted.
- The converted document must fit DynamoDB's 400 KB item limit. A 5 MB Word file with lots of text can go over it. Show a clear message: "This file is too large to import."
- The seed script is safe to run more than once (it won't create duplicates), and it runs on both local and AWS.

## What they will judge
1. Turning a vague prompt into a clear product slice.
2. Full stack work: frontend, backend, database, access rules.
3. Quality of the editing experience.
4. File upload and sharing done sensibly.
5. Being able to deploy a working build.
6. Clean, maintainable code.
7. Smart priorities and honest tradeoffs.
8. Clear writing and speaking.
9. Mature AI use without dropping engineering standards.

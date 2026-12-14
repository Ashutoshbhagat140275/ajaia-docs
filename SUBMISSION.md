# Submission — Ajaia Docs

## Links

- **Live app:** https://main.d311axgebfyym1.amplifyapp.com (AWS: Amplify + API Gateway + Lambda + DynamoDB, region ap-south-1)
- **Source code:** https://github.com/Ashutoshbhagat140275/ajaia-docs (public; also `ajaia-docs-source.zip` in this folder)
- **Walkthrough video:** `ajaia-docs-walkthrough.mp4` in this folder (narrated, 3 min 17 s); the online link is in `VIDEO_URL.txt`

## Test accounts (no passwords)

Pick a user on the first screen. The session is per browser tab, so you can use one tab per user.

| User | Use it to see |
|---|---|
| Alice Rao | The owner: "Welcome to Ajaia Docs", Share dialog, rename, delete |
| Bob Mehta | An Editor on Welcome (can edit, can't rename, share or delete) |
| Carol Diaz | A Viewer on Welcome (read-only, sees live changes) |

## What's in this folder

| Item | What it is |
|---|---|
| `SUBMISSION.md` | This file: links, test accounts, what works, what's incomplete, what's next |
| `README.md` | Local setup and run instructions, tests, deployment, file import rules, known limits |
| `ARCHITECTURE.md` | Architecture note: what I prioritized and why, data model, deliberate cuts, risks |
| `AI_WORKFLOW.md` | AI workflow note: tools, where AI helped, what I changed or rejected, how I verified |
| `VIDEO_URL.txt` | Walkthrough video link |
| `ajaia-docs-walkthrough.mp4` | The narrated, captioned walkthrough of the live app (3 min 17 s) |
| `LIVE_URL.txt` | The live product URL and test accounts |
| `ajaia-docs-source.zip` | Full source code, same as the GitHub repo |
| `screenshots/` | Pictures of the main screens |

Inside `ajaia-docs-source.zip`:

| Path | What it is |
|---|---|
| `shared/`, `api/`, `web/`, `scripts/`, `e2e/` | Source code and tests |
| `template.yaml`, `amplify.yml` | Infrastructure (AWS SAM) and frontend build |
| `requirements/`, `spec/` | Requirements and technical spec (with the phased build plan) |
| `design/` | Design system, screen designs, and a PNG of every designed screen (`design/screens/`) |
| `video/` | The walkthrough (with and without voice) and how it was recorded |

## What works (verified)

- Pick a demo user. Every API call and socket checks a signed token.
- Create, rename (owner), edit and delete (owner) documents. Rich text: bold, italic, underline, strikethrough, inline code, Heading 1–3, bulleted and numbered lists, code block, links (http, https and mailto only), alignment, undo/redo.
- Formatting is kept after a refresh. Content is stored as schema-checked TipTap JSON.
- Documents list with **My documents / Shared with me** tabs, role badges, newest first, title search, and delete with a confirmation.
- **Import** .txt, .md, .docx and .html files (up to 5 MB) as new documents, with clear errors.
- **Sharing:** add someone by email as Editor or Viewer, change their role, remove them. The server enforces the rules. Removing someone closes their open session at once.
- **Live co-editing:** edits appear instantly in other tabs, with presence avatars, named colored cursors, and a Live / Reconnecting… / Offline status. Viewers watch live, read-only.
- **No silent overwrites:** a version check (409 → "Reload" banner) in HTTP mode, and append-only live edits.
- **Tests:** 40 automated tests plus 2 browser tests, all passing.

## What's incomplete

- On AWS, the first live edits after an idle period can take a second or two to show up for others. Cold Lambdas, plus this account's limit of 10 Lambdas running at once, cause it. Batching and a self-healing resync keep the text correct, and the live browser test passes on the deployed site.
- No real authentication (by design for the demo).
- No phone-specific layout.

## What I'd build next with 2–4 more hours

1. A short-lived WebSocket ticket instead of the token in the URL, plus re-checking the role on each live edit.
2. Version history, built from the compacted Yjs snapshots that are already stored.
3. Export to Markdown and PDF.
4. Comments on a text selection, and a phone layout.

# Submission — Ajaia Docs

## Links

- **Live app:** https://main.d311axgebfyym1.amplifyapp.com (AWS: Amplify + API Gateway + Lambda + DynamoDB, region ap-south-1)
- **Source code:** GitHub repo `Ashutoshbhagat140275/ajaia-docs` (also zipped in this folder)
- **Walkthrough video:** https://claude.ai/artifact/PtwrWK5e2h6jN4D2h2UyVE (narrated; also `video/walkthrough-voice.mp4`; see `VIDEO_URL.txt`)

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
| `README.md` | Local setup, tests, deploy steps, file import rules, known limits |
| `ARCHITECTURE.md` | Architecture note: what I prioritized and why, data model, cuts, risks |
| `AI_WORKFLOW.md` | AI workflow note |
| `SUBMISSION.md` | This file |
| `VIDEO_URL.txt` | Walkthrough video link |
| `video/walkthrough-voice.mp4` | The narrated, captioned walkthrough (3 min 17 s) |
| `video/walkthrough.mp4`, `VIDEO_SCRIPT.md` | Captions-only version, and a timed script for recording your own voice |
| `shared/`, `api/`, `web/`, `scripts/`, `e2e/` | Source code |
| `template.yaml`, `amplify.yml` | Infrastructure (AWS SAM) and frontend build (Amplify) |
| `requirements/`, `spec/` | Requirements and technical spec (with the phased build plan) |
| `design/` | Design handover, design-system source and the screens canvas source |
| `design/screens/` | A PNG of every designed screen (29) |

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

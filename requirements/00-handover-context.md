# 00 – Handover Context

Read this first. Someone new should understand the whole project from this file.

## Who the "client" is
**Ajaia** – the hiring company. This is a take-home assignment for an **AI-Native Full Stack Developer** role.
They judge product judgment, priorities, full-stack work, deployment and honest communication,
as much as the code. Time box: **4–6 hours**. Reviewers must not have to pay for anything.

## What we are building
A small Google-Docs-style editor:
- Pick a seeded user (Alice / Bob / Carol), no password.
- Create, rename, edit (rich text), autosave, reopen and delete documents.
- Import `.txt / .md / .docx / .html` (≤ 5 MB, converted in the browser, cleaned on the server) as a new document.
- Share by email as **Viewer** or **Editor**; the owner manages access; lists split into "My documents" / "Shared with me".
- **Real-time co-editing** (Yjs over the API Gateway WebSocket API) with avatars, cursors and connection status – **time-boxed**: if the core isn't deployed and solid by ~3 hours, ship a "version check + warn" instead.

## Stack (decided)
React + Vite + TipTap · Express on Lambda (HTTP API) · API Gateway WebSocket + Lambda + Yjs ·
DynamoDB · AWS SAM (backend infra) · Amplify Hosting (frontend) · Vitest/Supertest/Playwright ·
local: `npm run dev` + dynalite, **no Docker**.

## How the requirements were gathered
The assignment brief was given as the source. Then 7 rounds of tick-box questions:
1. Big picture (stack, hosting, login, stretch)
2. Create & edit
3. Upload & persistence
4. Sharing (access rules + conflicts)
5. Real-time co-editing details
6. Shipping (tests, infra, docs)
7. Gap round (local run, seed, size limit, test order)

## Files
| File | Contents |
|---|---|
| `00-handover-context.md` | This file |
| `01-current-process.md` | The brief broken into stages + every round's answers and what they mean |
| `02-final-requirements.md` | Modules M1–M7, access table, data model, API, tests, phases, out of scope, submission list |
| `06-remaining-questions.md` | Small open points with suggested defaults |

## Key decisions and why
- **Seeded users + JWT:** reviewers can test sharing in seconds, while the server still enforces real access rules.
- **TipTap JSON storage:** keeps formatting exactly; works with Yjs for live editing.
- **Browser-side file conversion:** avoids Lambda's 6 MB request limit (files get ~33% bigger on the way); the server still sanitizes.
- **Version number on every save:** a safety net against silent overwrites if live editing is cut.
- **Real-time is the biggest risk:** built last, after the core is deployed.

## Risks to watch
- Live editing on Lambda (WebSocket fan-out, 128 KB message limit, saving Yjs state) can eat the time box.
- DynamoDB 400 KB item limit for large documents and Yjs state.
- dynalite (local database) is not actively updated; the in-memory store is the fallback.
- Four test suites + live editing + docs + video in 4–6 hours is tight → keep the test order and the cut order.

## What is still open
See `06-remaining-questions.md` (local DB choice, demo reset, revoke during a live session, AWS region/CLI, code delivery, video tool).

## Next step
Run the **technical-spec** skill to turn these requirements into a build plan.

# 00 - Spec Handover: Ajaia Docs

## Project
Ajaia Docs is a small Google-Docs-style editor built as a 4–6 hour take-home for Ajaia's
"AI-Native Full Stack Developer" role. Three seeded users (Alice, Bob, Carol) pick themselves
from a switcher, create and edit rich-text documents with autosave, import `.txt/.md/.docx/.html`
files as new documents, and share documents as Viewer or Editor. As a time-boxed stretch,
two people can edit the same document live. Reviewers use a live AWS URL; developers run it
locally with `npm run dev` (no Docker).

## Source
Written from: requirements/00-handover-context.md, requirements/02-final-requirements.md (2026-12-14).

## Modules
| ID | Module | Phase |
|---|---|---|
| M1 | Users & session | 1 |
| M2 | Documents (create, rename, edit, save, delete) | 1 |
| M3 | Documents list | 1 |
| M4 | File import | 2 |
| M5 | Sharing | 2 |
| M6 | Real-time co-editing | 3 (time-boxed) |
| M7 | Delivery & quality | all |

## Hard parts
- **Live editing on Lambda:** Lambda can't hold an open connection, so we use the API Gateway WebSocket API. It keeps the connection; Lambda runs once per message. Yjs (a library that merges edits from many people without losing any) does the merging.
- **Saving Yjs state safely:** two Lambdas may save the same document at the same moment. We need a "conditional write" (DynamoDB only saves if nobody changed the row since we read it) or an append-only design.
- **Access checks in two places:** the HTTP API and the WebSocket must both check the same roles, so the rules live in one shared function.
- **Local = AWS:** dynalite (a pure-Node copy of DynamoDB) and a small Node WebSocket server must call the same handler code as the Lambdas.
- **Size limits:** DynamoDB rows max 400 KB; WebSocket messages max 128 KB (32 KB per frame).
- **Time box:** core first, deploy at ~3h, then live editing.

## Stack (recommended)
| Part | Tool | Why (plain words) |
|---|---|---|
| Language | TypeScript | Catches many mistakes before running; one language front and back. |
| Frontend | React + Vite | Fast to start and build; you chose React. |
| Editor | TipTap (+ Collaboration extensions) | Rich text ready-made; works with Yjs. |
| Styling | Tailwind CSS | Quick, consistent styles without writing many CSS files. |
| API | Express on Lambda via `serverless-http` | Normal Express code that also runs on Lambda. |
| Live editing | API Gateway WebSocket API + Lambda + Yjs | All inside AWS, as you chose. |
| Database | DynamoDB (dynalite locally) | AWS always-free tier; no server to run. |
| Validation | zod | Checks the shape of incoming data in one line per field. |
| Infra | AWS SAM (`template.yaml`) | One file creates all AWS backend parts. |
| Frontend hosting | AWS Amplify Hosting | Builds and hosts the React app from git. |
| Tests | Vitest + Supertest, Playwright | Fast unit/API tests; one browser click-through. |
| Code layout | npm workspaces: `web`, `api`, `shared` | One repo; shared types and access rules. |

## Round 1 decisions (stack details)
| Question | Answer |
|---|---|
| Language | TypeScript (web, api, shared) |
| Styling | Tailwind CSS |
| AWS readiness | Account, AWS CLI and SAM CLI ready and logged in |
| Open points from requirements | Use recommended defaults, written as ASSUMPTION |

**What this means for the build**
- One `tsconfig` base; the `shared` package holds types, zod schemas and the access-rule function, used by both `web` and `api`.
- Tailwind is set up in the setup task; no component library (dialogs and toasts are small hand-built components).
- The setup task can deploy straight away with `sam deploy`; no AWS install step.

## Round 2 decisions (hosting and data)
| Question | Answer |
|---|---|
| AWS region | `ap-south-1` (Mumbai) |
| Saving live Yjs edits | Append each edit as its own row; merge on load; compact when there are many |
| Environments | Local + one live |
| Frontend deploy | Amplify Hosting connected to the GitHub repo (auto-deploy on push to `main`) |

**What this means for the build**
- New table `DocUpdates`: one row per live edit. Rows are never overwritten, so two Lambdas saving at once can't clash. Compaction (squashing many rows into one) writes a new row first, then deletes only the rows it merged.
- SAM stack name `ajaia-docs`, region `ap-south-1`. Amplify app in the same region.
- No staging copy. "Done when" checks run locally; phase checks also run on the live URL.
- The code must be on GitHub before the first Amplify deploy (setup task). Connecting GitHub to Amplify is a one-time click step in the AWS console that the user does.

## Assumptions
- ASSUMPTION: local database is `dynalite`, started by `npm run dev` (requirements/06 Q1).
- ASSUMPTION: no automatic demo reset; `npm run seed` can be re-run against AWS (requirements/06 Q2).
- ASSUMPTION: removing access is enforced on the next save/reconnect; closing a live socket at once is a nice-to-have (requirements/06 Q3).
- ASSUMPTION: code is delivered as a public GitHub repo + zip in the Drive folder (requirements/06 Q5).
- ASSUMPTION: walkthrough video on Loom, unlisted (requirements/06 Q6).

## Design refinements vs the requirements
- **Import cleaning:** the browser converts the file to HTML, cleans it with DOMPurify and turns it into TipTap JSON. The server receives **JSON, never HTML**, and checks it against the editor schema plus a link-protocol check. Unknown content types can't be stored, so the server-side cleaning the requirements ask for is still met, with less code.
- **Live save path:** once live editing ships, content is saved through the WebSocket (Yjs updates). HTTP `PATCH` keeps title renames, and content saves stay as the fallback. Compaction writes a JSON snapshot and bumps `version`, so an old non-live tab gets a 409 instead of overwriting.
- **Users live in code** (`SEEDED_USERS`), not in a table: the list is fixed.
- **Lambda bundling** uses our own esbuild script, not SAM's built-in esbuild, because SAM's has trouble with npm workspaces.
- **TipTap v3:** Underline and Link are inside StarterKit; the cursor extension is `CollaborationCaret`.

## Phases (from requirements)
| Phase | Delivers | Target |
|---|---|---|
| 1 Core editor | Users, create/format/autosave/rename/delete, live URL | ~1.75 h |
| 2 Import and sharing | All required features; **checkpoint** | ~3 h |
| 3 Live editing | Two people edit live, presence, cursors | ~5 h (skip if checkpoint says so) |
| 4 Ship | E2E test, docs, final check | ≤ 6 h |

## Files
| File | What it holds |
|---|---|
| spec/00-spec-handover.md | This file: decisions, assumptions, refinements |
| spec/01-architecture.md | Diagram, parts, folder structure, request flows, background jobs, env vars, environments, security, local dev, deployment |
| spec/02-data-model.md | DynamoDB tables, seeded users, content format, access rules |
| spec/03-api-and-integrations.md | Every HTTP route and WebSocket message, AWS services |
| spec/04-screens.md | Every screen, buttons, empty and error states |
| spec/05-build-plan.md | 14 tasks in 4 phases with Read only lines and "Done when" checks |
| spec/06-open-tech-questions.md | Small open points with recommended answers |
| spec/07-agent-playbook.md | How to run each Claude Code session |
| spec/progress.md | Notes each session adds |
| spec/08-ui-design.md | How every screen looks: links, layout patterns, components, states, picture paths |
| design/ | Design handover, directions page, Design System source, canvas source, screen pictures (`design/screens/`), generator scripts |
| web/src/styles/tokens.css | Design tokens as Tailwind v4 `@theme` (written before the app; wired in by T1.2) |
| CLAUDE.md | Starter rules for every build session |

## Still open
- See spec/06-open-tech-questions.md (none block phase 1).
- Live URLs are filled into 01 Environments during T1.1.

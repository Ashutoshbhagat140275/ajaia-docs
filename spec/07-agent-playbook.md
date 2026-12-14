# 07 - Agent Playbook

How to run Claude Code sessions to build this project with the fewest tokens and the least time.
`05-build-plan.md` says **what** to build. This file says **how to run each session**.
Tokens = the agent's reading-and-writing budget. Less reading means lower cost and faster answers.
The whole build is time-boxed to 4–6 hours, so sessions must stay short and focused.

## 1. The loop for every task
1. Start a **new session** for each task. Never continue an old one.
2. Pick the model and effort from the table in section 3 (model picker in the app).
3. Paste the start message (section 2).
4. The agent reads only: `CLAUDE.md`, `spec/00-spec-handover.md`, `spec/progress.md`, its task in `spec/05-build-plan.md`, and the parts in the task's **Read only** line.
5. It builds on its own branch: `task/<ID>-<short-name>` (for example `task/T1.3-documents-api`). T1.1 creates the repo and works on `main`.
6. While working, it runs only this task's tests, quietly (section 8).
7. At the end, it runs the full test suite once (`npm test`).
8. It checks every "Done when" line locally (phase checks: also on the live URL).
9. It merges the branch into `main` (fast-forward), ticks the task in `05-build-plan.md`, and adds 3–5 lines to `spec/progress.md`.
10. The session ends. Pushing `main` redeploys the web app on Amplify; the backend redeploys only with `npm run deploy:api`.

## 2. Start message
    Read CLAUDE.md, spec/00-spec-handover.md and spec/progress.md.
    Then build task T1.1 from spec/05-build-plan.md.
    Read only the spec parts listed in that task's "Read only" line.
    Follow spec/07-agent-playbook.md.

Change `T1.1` to the task you are starting.

## 3. Task table
| Task | Name | Level | Model | Parallel | Review |
|---|---|---|---|---|---|
| T1.1 | Project setup and empty deploy | Hard | Opus, medium | - | Yes |
| T1.2 | Users, session and access rules | Hard | Opus, medium | - | Yes |
| T1.3 | Documents API | Hard | Opus, medium | - | Yes |
| T1.4 | Documents list and editor screens | Normal | Sonnet | - | - |
| T1.5 | Phase 1 check | Check | Sonnet | - | Manual checklist |
| T2.1 | Sharing | Hard | Opus, medium | Lane A | Yes |
| T2.2 | File import | Hard | Opus, medium | Lane B | Yes |
| T2.3 | Phase 2 check and checkpoint | Check | Sonnet | - | Audits / manual checklist |
| T3.1 | Live editing backend | Hard | Opus, medium | - | Yes |
| T3.2 | Live editing in the editor | Hard | Opus, medium | - | Yes |
| T3.3 | Phase 3 check | Check | Sonnet | - | Manual checklist |
| T4.1 | Browser end-to-end test | Normal | Sonnet | Lane A | - |
| T4.2 | Submission documents | Normal | Sonnet | Lane B | - |
| T4.3 | Final check | Check | Sonnet | - | Manual checklist |

Why so many Hard tasks: T1.1 sets up the cloud, T1.2/T2.1 decide who can see what (a mistake leaks documents), T1.3 can lose edits (version check), T2.2 is where outside files enter (unsafe content), and T3.x moves live edits between people (a mistake loses or leaks text).

**When to change the model**
- A Sonnet task fails the same test 3 times: new session on Opus (medium).
- An Opus task is stuck on one bug: high effort for that one session only.
- Never change the model mid-session.

## 4. How to read the "Read only" line
- Format: `- **Read only:** 02 Table: Shares, Access rules · 03 M5 - Sharing`
- The number is the spec file: `01` architecture, `02` data model, `03` API and integrations, `04` screens, `05` build plan, `06` open tech questions, `07` this playbook. Parts are separated by ` · `; headings inside one file by `, `.
- After the number come **headings of that file**, written as they appear (without the `#` marks). In `02`, tables are `Table: <name>`. In `07`, sections are written with their number, e.g. `9. Extra checks`.
- Text in brackets narrows a big section to the part you need: `03 M3 - Documents list (scope=shared)` means read that section but only build the `scope=shared` part. `06 Open Tech Questions (#8)` means only row 8.
- `requirements/02-final-requirements.md section 9` (only in T4.3) means the `## 9.` heading of that requirements file.
- `08` = `08-ui-design.md`. `pic <path>` = open only that picture, and only for your task's screens. Other state pictures for your screens are listed in that `08` section; open one only when you build that state.
- Find a section with Grep on its heading (for example `Grep "^## M5 - Sharing" spec/03-api-and-integrations.md -n`), then Read with `offset` and `limit` up to the next `## ` heading.
- If something needed is missing, read just that section, and add it to the task's Read only line at the end of the task.

## 5. Progress notes (spec/progress.md)
Add 3–5 lines per task, newest at the bottom. Only what the next session would otherwise have to search for:
- file paths and function names created,
- new libraries or env variables (and why),
- surprises (a library quirk, an AWS setting),
- anything left half done.

Example:

    ## T1.3 Documents API - done 2026-12-15
    - Routes: api/src/routes/documents.ts (create, get, patch, remove, list)
    - validateContent in api/src/services/content.ts uses getSchema(editorExtensions) + Node.fromJSON
    - 409 via ConditionExpression "version = :base" in repos/documents.ts saveContent()
    - Surprise: @tiptap/core getSchema works in Node without a DOM

Each phase check task squashes that phase's notes into a 5–8 line summary.
Also log the **hours spent** at each phase check (needed for the T2.3 checkpoint and SUBMISSION.md).

## 6. Running tasks side by side
| When | Session A | Session B |
|---|---|---|
| After T1.5 | T2.1 Sharing | T2.2 File import |
| After T2.3 (or T3.3) | T4.1 Browser end-to-end test | T4.2 Submission documents |

Rules:
- Each session has its own git worktree and branch.
- Never the same file. Shared files to watch in T2.1 / T2.2: `api/src/app.ts` (route registration), `api/src/routes/documents.ts` (T2.1 adds `scope=shared` and delete-shares; T2.2 adds `/import`), `web/src/pages/DocumentsPage.tsx` (badges vs Import button), `shared/src/schemas.ts`, `shared/src/types.ts`, `package.json` (new libraries). Keep edits in these files small and in separate functions.
- In T4.1 / T4.2 the only shared file is `package.json` (T4.1 adds Playwright) and `README.md` (T4.2 owns it; T4.1 writes its notes in progress.md instead).
- Merge in task order: T2.1 before T2.2; T4.1 before T4.2. Resolve conflicts in the second merge.
- Running side by side is optional. With one person driving, serial is fine.

## 7. Search helper
**Do not spawn subagents** (the user's global rule forbids it). For "where is X?" questions use Grep or Glob directly, then Read with offset/limit. Keep searches narrow (one folder, one pattern).

## 8. Tests
- While building, run only the task's test file, quietly:
  - `npx vitest run --reporter=dot api/test/access.test.ts`
  - `npx vitest run --reporter=dot shared/src/access.test.ts`
  - `npx vitest run --reporter=dot web/src/import/convert.test.ts`
  - `npx vitest run --reporter=dot api/test/realtime.test.ts`
- End of task: `npm test` once (runs `vitest run --reporter=dot` for all projects).
- Browser test: `npm run test:e2e` (`playwright test --reporter=line`). Run it in the background; it starts the dev servers itself.
- Read only the failures. Don't paste whole logs into the chat.
- API tests start their own dynalite on a random port (`api/test/setup.ts`), so they don't clash with `npm run dev`.

## 9. Extra checks
| Check | When | Why only then |
|---|---|---|
| Self-review of the diff (checklist below), or `/code-review medium` typed by the user if it runs without subagents | After every Hard task | Mistakes there leak documents or lose edits |
| `backend-security-audit` and `frontend-qa-audit` skills | T2.3 only, and only if they run without subagents | Costly; once is enough for a take-home |
| Manual checklist below | Every phase check | Cheap, always possible |

**Self-review checklist (Hard tasks)**
- Every new route calls `requireUser` and checks `can(role, action)` on the server.
- No-access answers are 404 and look the same as "doesn't exist".
- Every request body goes through a zod schema; errors use the standard shape.
- No secret or token is logged or committed.
- DynamoDB writes that can race use a condition (version check, put-if-not-exists).

**Manual checklist (phase checks)**
- Every "Done when" line of the phase, ticked one by one.
- Try as each of Alice, Bob, Carol, plus "no token".
- Browser console clean; network tab shows no 500s.

## 10. Don't
- Don't continue an old session for a new task.
- Don't read whole spec files.
- Don't run the full test suite again and again; once at the end.
- Don't edit `CLAUDE.md` or this file mid-session.
- Don't let two parallel sessions touch the same file.
- Don't paste long logs into the chat.
- Don't spawn subagents or workflows.
- Don't start phase 3 if the T2.3 checkpoint said skip.
- Don't invent text for `AI_WORKFLOW.md`; the user writes their own experience.

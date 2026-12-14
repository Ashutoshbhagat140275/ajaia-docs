# Ajaia Docs

## What this is
A small Google-Docs-style editor (take-home for Ajaia, time-boxed to 4–6 hours): seeded users, rich-text docs with autosave, file import, Viewer/Editor sharing, and time-boxed live co-editing.

## Read first
- spec/00-spec-handover.md: decisions and context
- spec/progress.md: short notes from earlier tasks
- spec/05-build-plan.md: the task list. Build one task at a time. Read only the spec parts in the task's **Read only** line.
- spec/07-agent-playbook.md: how to run a session (tests, searching, progress notes)
- spec/08-ui-design.md: how each screen looks (read only your screen's section) + `design/screens/` pictures

## Stack
- web: React + Vite + TypeScript + Tailwind + TipTap v3 (Amplify Hosting)
- api: Express on Lambda via serverless-http; WebSocket API + Lambda + Yjs for live editing
- shared: types, zod schemas, seeded users, `can()` access rules, editor extensions
- data: DynamoDB (dynalite locally, no Docker); infra: AWS SAM, stack `ajaia-docs`, region ap-south-1

## Commands
- Install: `npm install`
- Run locally: `npm run dev` (dynalite :4567, api :3001, ws :3002, web :5173)
- Test: `npm test` · one file: `npx vitest run --reporter=dot <file>` · browser: `npm run test:e2e`
- Deploy backend: `npm run deploy:api` · seed live: `npm run seed -- --aws` · web deploys on push to `main`

## Rules
- Follow the names in spec/02-data-model.md exactly.
- Access is decided on the server with `can()` from shared/src/access.ts. No role = 404; role without the right = 403.
- Follow `spec/08-ui-design.md` and the screen pictures. Use the design tokens (`web/src/styles/tokens.css`), never raw colors or sizes. If a design looks wrong or is missing, stop and ask; do not change the look in code on your own.
- Do not add a new library without saying why.
- Never commit secrets. Use .env.local; pass JwtSecret to SAM with --parameter-overrides.
- Do not spawn subagents. Search with Grep/Glob directly.
- After a task: run all tests once, check every "Done when" line, tick the task in spec/05-build-plan.md, and add 3-5 lines to spec/progress.md.
- If the spec is wrong or missing something, stop and ask. Then update the spec file.

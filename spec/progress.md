# Progress Notes

Short notes after each task, newest at the bottom. Format and rules: `spec/07-agent-playbook.md` section 5.
Write only what the next session would otherwise have to search for. Log hours spent at each phase check.

## Build sprint (T1.2–T4.2 equivalent) - done 2026-12-15, 00:07 → 00:36
- Built in one session, not task by task: shared/, api/ (HTTP + WebSocket), web/, scripts/, e2e/. Phase 3 (live editing) shipped; the T2.3 checkpoint said "go".
- Tests: `npm test` 40 passing (api access/import/realtime, shared rules, web import converters); `npm run test:e2e` 2 passing (Playwright on installed Edge, own ports 5190/3091/3092/4597).
- Deviations from spec: session in sessionStorage (one user per tab, for demoing sharing in one browser); the collab editor is created only after live-state loads (prevents a stray empty paragraph); viewers never send Yjs updates; dev ports configurable (`WEB_PORT`/`PORT`, `API_PORT`, `WS_PORT`, `DB_PORT`).
- Infra: `template.yaml` passes `sam validate --lint`; `npm run build:api` bundles both Lambdas (aws-sdk external). NOT deployed yet; Amplify app and the T1.1 user step are still to do.
- Repo: github.com/Ashutoshbhagat140275/ajaia-docs (private), branch main.

## Deployment - done 2026-12-15
- AWS account 346720668808 (default CLI profile), region ap-south-1. Stack `ajaia-docs` (SAM, config in git-ignored samconfig.toml with the JwtSecret).
- HTTP API https://s7zexbz51f.execute-api.ap-south-1.amazonaws.com · WebSocket wss://z3w6juzry1.execute-api.ap-south-1.amazonaws.com/live
- Web: Amplify app d311axgebfyym1, manual deploys via `python scripts/deploy_web.py d311axgebfyym1` → https://main.d311axgebfyym1.amplifyapp.com
- Surprise: account Lambda concurrency = 10 → per-keystroke WS messages were throttled and lost. Fix: client batching (200 ms), presence throttle (300 ms), full-state resync 2 s after typing; Lambdas 1024 MB. Live E2E (`PW_BASE_URL=... npm run test:e2e`) passes.

<!-- Example:
## T1.3 Documents API - done 2026-12-15
- Routes: api/src/routes/documents.ts (create, get, patch, remove, list)
- validateContent in api/src/services/content.ts uses getSchema(editorExtensions) + Node.fromJSON
- 409 via ConditionExpression "version = :base" in repos/documents.ts saveContent()
- Surprise: @tiptap/core getSchema works in Node without a DOM
-->

# 01 - Architecture

## The big picture
The React app (on Amplify) talks to two AWS entry points. The **HTTP API** (normal
request → answer) runs one Express app inside one Lambda. The **WebSocket API** (a connection
that stays open) runs three small Lambdas for live editing. All data is in DynamoDB.
Access rules live in one shared function, used by both entry points.

    [Browser: React + TipTap]
        |  HTTPS (JSON, Bearer JWT)            |  WSS (Yjs updates + presence)
        v                                       v
    [API Gateway HTTP API]               [API Gateway WebSocket API]
        |                                       |  $connect / $disconnect / $default
        v                                       v
    [Lambda: api (Express)]              [Lambdas: wsConnect, wsDisconnect, wsMessage]
        \                                     /        |
         \                                   /         +--> [API Gateway Management API]
          v                                 v               (push messages to other browsers)
                [DynamoDB: Documents, Shares, DocUpdates, Connections]

Locally the same code runs as:

    [Vite dev server :5173] --> [Express :3001] --> [dynalite :4567]
                            --> [Node ws server :3002] (calls the same ws handlers)

## Parts
| Part | What it does | Tool |
|---|---|---|
| web | Screens: user switcher, documents list, editor, share dialog, import | React 18 + Vite + TypeScript + Tailwind + React Router + TipTap |
| api (HTTP) | Session, documents, sharing, import, live-state load | Express + `serverless-http` on Lambda (Node 22) |
| api (WebSocket) | Live edit relay, presence relay, saving Yjs updates, compaction | 3 Lambda handlers + Yjs |
| shared | Types, zod schemas, seeded users, TipTap extension list (the editor's "schema"), `can()` access function | TypeScript package used by web and api |
| Database | All data | DynamoDB (on-demand); dynalite locally |
| Infra | Creates all backend AWS parts | AWS SAM (`template.yaml`) |
| Web hosting | Builds and serves the React app | Amplify Hosting linked to GitHub |

## Folder structure
    /
    ├─ package.json            npm workspaces: web, api, shared; root scripts (dev, test, build, seed)
    ├─ tsconfig.base.json
    ├─ template.yaml           SAM: HTTP API, WebSocket API, Lambdas, DynamoDB tables
    ├─ amplify.yml             Amplify build steps for web
    ├─ scripts/
    │   ├─ dev.ts              starts dynalite + creates tables + seeds + api + ws server + web
    │   ├─ seed.ts             seeds users' sample docs/shares (safe to re-run)
    │   └─ build-api.mjs       esbuild: bundles each Lambda into api/dist/<name>/index.js
    ├─ shared/src/
    │   ├─ users.ts            SEEDED_USERS
    │   ├─ access.ts           Role, Action, can(role, action)
    │   ├─ schemas.ts          zod schemas for every request body
    │   ├─ editor.ts           editorExtensions (TipTap extension list) + limits
    │   └─ types.ts            DocumentSummary, DocumentDetail, ShareEntry, ApiError
    ├─ api/src/
    │   ├─ app.ts              createApp(): Express app, cors, json, routes, error handler
    │   ├─ lambda.ts           HTTP Lambda entry (serverless-http(createApp()))
    │   ├─ local.ts            local entry: app.listen(3001)
    │   ├─ auth.ts             signToken, requireUser middleware
    │   ├─ errors.ts           HttpError, errorHandler
    │   ├─ db/client.ts        DynamoDBDocumentClient (endpoint from env)
    │   ├─ db/tables.ts        table names + createTablesLocal()
    │   ├─ repos/documents.ts  documents data access
    │   ├─ repos/shares.ts     shares data access
    │   ├─ repos/docUpdates.ts append, loadMerged, compact
    │   ├─ repos/connections.ts
    │   ├─ services/access.ts  getRole(userId, docId), requireAction(...)
    │   ├─ services/content.ts validateContent(json) (schema + link check + size)
    │   ├─ services/yjs.ts     seedFromJson, mergeUpdates, toJsonSnapshot
    │   ├─ routes/session.ts, routes/documents.ts, routes/shares.ts, routes/live.ts
    │   ├─ ws/handlers.ts      onConnect, onDisconnect, onMessage (pure; take a Broadcaster)
    │   ├─ ws/broadcaster.ts   Broadcaster interface + ApiGatewayBroadcaster
    │   ├─ ws/lambda.ts        3 WebSocket Lambda entries
    │   └─ ws/local.ts         local `ws` server + LocalBroadcaster
    ├─ api/test/               access.test.ts, import.test.ts, realtime.test.ts, setup.ts
    ├─ web/src/
    │   ├─ main.tsx, App.tsx   router
    │   ├─ lib/api.ts          fetch wrapper (adds token, parses ApiError)
    │   ├─ lib/session.ts      current user + token in localStorage
    │   ├─ import/convert.ts   fileToHtml(file), htmlToDoc(html)
    │   ├─ pages/LoginPage.tsx, DocumentsPage.tsx, EditorPage.tsx
    │   ├─ components/Toolbar.tsx, ShareDialog.tsx, ImportButton.tsx, Toasts.tsx, SaveStatus.tsx, PresenceBar.tsx
    │   └─ live/useLiveDoc.ts  Yjs doc + WebSocket provider hook
    ├─ web/src/import/convert.test.ts
    ├─ e2e/share-flow.spec.ts  Playwright
    └─ docs: README.md, ARCHITECTURE.md, AI_WORKFLOW.md, SUBMISSION.md, VIDEO_URL.txt, screenshots/

## Request flow: HTTP
1. Browser sends `Authorization: Bearer <jwt>`.
2. `requireUser` checks the JWT and sets `req.user`.
3. The route checks the body with a zod schema (400 if wrong).
4. `services/access.ts` gets the user's role on the document (`owner` / `editor` / `viewer` / none) and calls `can(role, action)` from `shared/access.ts`. No role → 404 (we don't reveal the doc exists). Role without the right → 403.
5. Repos read/write DynamoDB. Errors go to `errorHandler` → `{ error: { code, message } }`.

## Request flow: live editing
1. Editor page opens `wss://…?docId=<id>&token=<jwt>` (browsers can't add headers to WebSockets, so the token goes in the address).
2. `$connect` → `onConnect`: checks token + role. No role → refused. Saves a `Connections` row (with role).
3. Browser then calls `GET /api/documents/:id/live-state` over HTTP to get the merged Yjs state (avoids the 128 KB WebSocket message limit). If the doc has no updates yet, the server first seeds Yjs from the document's `content` JSON.
4. Each local edit → message `{ type: "update", data: <base64> }`. `onMessage`: role must be `owner` or `editor` (viewer edits are dropped), append to `DocUpdates`, set `Documents.updatedAt`, push to all other connections of that doc.
5. Presence → `{ type: "awareness", data }`: relayed to others (viewers too), never stored.
6. `$disconnect` → delete the `Connections` row; if it was the last connection, compact the doc (see Background jobs).

## Background jobs
No scheduler. Two jobs run inside normal handlers:

| Job | When it runs | What it does | What if it fails |
|---|---|---|---|
| Compact live edits | In `onMessage` when the doc has ≥ 100 update rows, and in `onDisconnect` for the last connection | Merge all `DocUpdates` rows into one, write it as a new row, delete the merged rows, write `Documents.content` (JSON snapshot) + `updatedAt` | Logged; nothing lost (rows are deleted only after the new row is written). Runs again next time. |
| Stale connection cleanup | When pushing to a connection returns 410 Gone; plus DynamoDB TTL on `Connections.ttl` | Delete the dead `Connections` row | Logged; TTL removes it within ~48h anyway. |

## Environment variables
(Names only. Real values go in `api/.env.local` / `web/.env.local` locally, never committed; on AWS they are set by SAM parameters or the Amplify console.)

| Name | Where | What it is for |
|---|---|---|
| `JWT_SECRET` | api | Signs session tokens. SAM parameter `JwtSecret` (NoEcho). |
| `ALLOWED_ORIGINS` | api | Comma list for CORS: the Amplify URL + `http://localhost:5173`. |
| `DYNAMO_ENDPOINT` | api (local only) | `http://localhost:4567` for dynalite. Not set on AWS. |
| `AWS_REGION` | api | `ap-south-1` (set by Lambda automatically). |
| `TABLE_PREFIX` | api | `ajaia-docs-` on AWS, `local-` locally. |
| `WS_CALLBACK_URL` | api (ws Lambdas) | Management API address used to push messages. Set by SAM. |
| `VITE_API_URL` | web | HTTP API address. |
| `VITE_WS_URL` | web | WebSocket API address. |

## Environments
| Name | URL | Used for |
|---|---|---|
| Local | http://localhost:5173 (api :3001, ws :3002, dynalite :4567) | Building and "Done when" checks. Data resets on restart (dynalite in memory) and is re-seeded. |
| Live | https://main.d311axgebfyym1.amplifyapp.com (API https://s7zexbz51f.execute-api.ap-south-1.amazonaws.com, WS wss://z3w6juzry1.execute-api.ap-south-1.amazonaws.com/live) | Reviewers; phase checks. |

## Security
- JWT (HS256, 12h expiry) holds `{ sub: userId }`. Only seeded user IDs are accepted.
- Every route except `POST /api/session` needs a valid token.
- Access is always decided on the server with `can()`; the UI only hides buttons.
- Unknown document or no access → 404 with the same message (no hint the doc exists).
- Content is stored as TipTap JSON and **checked against the editor schema** on the server: unknown node/mark types are rejected, so `<script>` or event handlers can't be stored. Link `href` must start with `http://`, `https://` or `mailto:`.
- Request body limit 1 MB in Express; content ≤ 350 KB (DynamoDB row limit is 400 KB).
- CORS only for `ALLOWED_ORIGINS`.
- `JWT_SECRET` is never in git. `.env.local`, `samconfig.toml` overrides with secrets, and `.aws-sam/` are git-ignored.
- Known limit (write in README): the token is in the WebSocket address, so it can appear in AWS access logs. Fine for seeded demo users.

## Local development
- `npm install` then `npm run dev` (`scripts/dev.ts`, run with `tsx`): starts dynalite in memory on 4567 → creates the 4 tables → seeds → starts api (3001), ws server (3002) and Vite (5173) together (`concurrently`).
- No Docker, no Java, no AWS account needed locally.
- If dynalite fails to install on a machine, fallback: ASSUMPTION in spec/06 Q1.

## Deployment
- Backend: `npm run build:api` (esbuild bundles `api/src/lambda.ts` and `api/src/ws/lambda.ts` into `api/dist/`) → `sam deploy` (stack `ajaia-docs`, region `ap-south-1`, `--parameter-overrides JwtSecret=… AllowedOrigins=…`). SAM `CodeUri` points at `api/dist/<fn>` (we bundle ourselves; this avoids SAM's trouble with npm workspaces).
- Seed live: `npm run seed -- --aws` (uses your AWS CLI login).
- Frontend: push to `main` → Amplify builds with `amplify.yml` (`npm ci` → `npm run build -w web`, output `web/dist`). SPA rewrite rule: `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>` → `/index.html` (200).
- Lambda runtime `nodejs22.x`, memory 512 MB, timeout 10 s (HTTP) / 6 s (ws).

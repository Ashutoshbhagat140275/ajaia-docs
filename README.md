# Ajaia Docs

A small collaborative document editor: rich-text documents with autosave, file import, Viewer/Editor sharing, and **live co-editing** (two people typing in the same document, with presence and named cursors).

- **Live demo:** https://main.d311axgebfyym1.amplifyapp.com (AWS ap-south-1)
- **Stack:** React + Vite + TipTap + Tailwind · Express on AWS Lambda · API Gateway WebSocket + Yjs · DynamoDB · AWS SAM · Amplify Hosting

## Demo users (no passwords)

Pick a user on the first screen. The session is **per browser tab**, so you can be Alice in one tab and Bob in another to try sharing in one browser.

| User | Email | What they show |
|---|---|---|
| Alice Rao | alice@ajaia.test | Owns "Welcome to Ajaia Docs", shared with Bob (Editor) and Carol (Viewer) |
| Bob Mehta | bob@ajaia.test | Editor on Welcome; owns "Bob's meeting notes" (not shared) |
| Carol Diaz | carol@ajaia.test | Viewer on Welcome (read-only, sees changes live) |

**Two-minute tour:** Tab 1 → Alice → open *Welcome* → **Share**. Tab 2 → Bob → *Shared with me* → open *Welcome* → type. Alice sees Bob's text and cursor live. Back in tab 1, remove Bob in the Share dialog: Bob's tab shows "Access removed".

## Run it locally

Needs **Node 22+** and npm. No Docker, no Java, no AWS account.

```bash
npm install
npm run dev
```

`npm run dev` starts, in one terminal:

| Part | Address |
|---|---|
| Web app (Vite) | http://localhost:5173 (or `$PORT`/`$WEB_PORT` if set) |
| API (Express) | http://localhost:3001 |
| Live editing (WebSocket) | ws://localhost:3002 |
| DynamoDB stand-in ([dynalite](https://github.com/mhart/dynalite)), in memory | http://localhost:4567 |

Data lives in memory and is re-seeded on every start.

## Tests

```bash
npm test            # 40 tests: access rules, import, realtime rules, shared rules
npm run test:e2e    # browser end-to-end (Playwright, Chromium), starts its own servers
```

- `api/test/access.test.ts` is the main one. It checks owner / editor / viewer / stranger against read, save, rename, share and delete. It also checks the 409 version conflict and that the server rejects unsafe content.
- `api/test/import.test.ts`: the server only accepts content that fits the editor schema. It rejects scripts, `javascript:` links and oversized documents.
- `api/test/realtime.test.ts`: strangers can't connect, a viewer's edits are dropped, an editor's edits are relayed and stored, edits are compacted on the last disconnect, and a removed user's socket is closed.
- `web/src/import/convert.test.ts`: `.md`, `.txt` and `.html` keep their formatting. Scripts, event handlers, images and unsafe links are removed. Wrong types, sizes over 5 MB and empty files are rejected.

## File import

The **Import file** button accepts **.txt, .md, .docx, .html — up to 5 MB**. Each file becomes a new document you own.

- The file is converted in the browser (`marked` for Markdown, `mammoth` for Word). DOMPurify cleans the result, and it becomes editor JSON.
- The server then checks that JSON against the editor schema. Anything the editor can't show is refused.
- Images, tables and complex Word layouts are dropped. Text, headings, lists, bold, italic, underline, links and code are kept.
- The text after conversion must fit about 350 KB (DynamoDB's row limit is 400 KB).

## Deploy (AWS, region ap-south-1)

Backend (HTTP API + WebSocket API + DynamoDB):

```bash
npm run build:api
sam deploy --guided   # first time: stack ajaia-docs, region ap-south-1,
                      # JwtSecret=<long random string>, AllowedOrigins=https://main.<appid>.amplifyapp.com
npm run seed -- --aws # demo users' documents and shares (safe to re-run)
```

Frontend: **AWS Amplify Hosting**, deployed without a Git link. One command builds the app against the stack's outputs and uploads it:

```bash
python scripts/deploy_web.py <amplify-app-id>    # live app: d311axgebfyym1
```

One-time setup (already done for the live app): run `aws amplify create-app --name ajaia-docs --platform WEB` with a rewrite so the app's routes work (source `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>`, target `/index.html`, type `200`). Then run `aws amplify create-branch --branch-name main`.

Alternatively, connect this repo in the Amplify console. It then builds with `amplify.yml`. Set `VITE_API_URL` to the `HttpApiUrl` output and `VITE_WS_URL` to the `WebSocketUrl` output.

Smoke-test a deployed site with the same browser tests:

```bash
PW_BASE_URL=https://main.d311axgebfyym1.amplifyapp.com npm run test:e2e
```

If `VITE_WS_URL` is empty, the editor falls back to HTTP autosave with a version check. Saving still works; it just isn't live.

## Project layout

```
shared/   types, zod schemas, seeded users, can() access rules, editor schema (used by web + api)
api/      Express app (HTTP Lambda), WebSocket handlers (3 Lambdas + local ws server), DynamoDB repos
web/      React app: pages, components, import converters, live-editing hook
scripts/  dev (one-command local stack), seed, Lambda bundling
spec/ requirements/ design/   requirements, technical spec, UI design and screen pictures
```

## Known limits

- The demo has no real login: anyone can pick a seeded user. Every API call and socket still checks a signed token and the user's role on the server.
- The WebSocket token travels in the connection URL, because browsers can't set headers on WebSockets. That's fine for seeded demo users. A real product would use a short-lived ticket.
- Local data is in memory and resets when `npm run dev` restarts.
- New AWS accounts allow only 10 Lambda functions to run at the same time. To stay under that, live edits are batched (every 200 ms) and presence updates are sent at most every 300 ms. Each editor also re-sends its full state 2 s after typing stops, so a message dropped by throttling heals itself. If the first edits arrive while the Lambdas are cold, they can take a second or two to appear for others.
- The layout is laptop-first. It works on a tablet, and is not tuned for phones.

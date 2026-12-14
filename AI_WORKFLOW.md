# AI workflow note

## Tools used

- **Claude Code** (Claude desktop app, Code tab) was the main agent. It worked in one session, with no sub-agents, using three skills I had set up beforehand:
  - `requirement-gathering`: turns a brief into requirement files through tick-box questions.
  - `technical-spec`: turns requirements into a spec and a phased build plan.
  - `ui-design`: makes a design system and screen designs before any code.
- **Claude artifacts** for the design work: a page of look-and-feel options, the Design System, and a screens canvas with a clickable demo. The walkthrough video page is hosted there too.
- **Sarvam AI text-to-speech** (`bulbul:v3`) for the walkthrough voice-over. It is driven by `scripts/voiceover.py`, which reads my API key from a local file.
- **Tools around the AI** (not AI themselves):
  - Playwright on Microsoft Edge: browser tests, and recording the walkthrough.
  - ffmpeg: video encoding and syncing the voice to the chapters.
  - AWS CLI and SAM CLI: deployment.
  - GitHub CLI: creating the repo.

## How the work was structured

1. **Requirement gathering:** 7 rounds of tick-box questions. Result: `requirements/`.
2. **Technical spec:** stack, data model, API, a phased build plan with "done when" checks, and an agent playbook. Result: `spec/`.
3. **UI design:** 3 directions, then a design system with tokens, then 3 editor layouts, then 29 screens. I reviewed and approved each module, and each screen has a PNG. Result: `design/` and `spec/08-ui-design.md`.
4. **Build:** time-boxed to 120 minutes. Core first, then live editing, then deploy files. The code was done about 27 minutes in.
5. **Deploy and smoke test:** to my AWS account (ap-south-1). The browser tests then ran against the live site.
6. **Walkthrough:** a scripted, captioned recording of the live site, plus the AI voice-over.

My role: I made the product and scope decisions, picked from the options at each stage, approved every stage before the next began, and pointed it at my own accounts. Claude Code wrote nearly all of the code, tests and documents.

## Where AI materially sped things up

- Turning the brief into a precise spec: the access-rule table, data model, API errors and build plan.
- Boilerplate-heavy parts: DynamoDB repos, the SAM template, the Tailwind token file, and the test matrix.
- The live-editing protocol (Yjs over API Gateway WebSocket) and its local twin, written against one handler interface.
- **The whole path from brief to running product in one sitting.** The planning and design phases meant the build had almost no back-and-forth. The full app with 40 passing tests took about 27 minutes of a 120-minute box. Deploying the backend and website to AWS took about 15 more. Without AI, the spec, design system and tests alone would have used most of the 4–6 hours.

## AI output I changed or rejected

**My own decisions where I overrode the AI's recommendation** (from the tick-box rounds):

- **Stack:** React + Node/Express instead of the recommended Next.js.
- **Hosting:** AWS Amplify + Lambda instead of the recommended Vercel + Postgres. This led to DynamoDB, an API Gateway WebSocket and AWS SAM.
- **Conflicts:** real-time co-editing instead of the recommended "detect and warn". I kept a fallback: if live editing wasn't solid at about 3 hours, ship "detect and warn" instead.
- **Local setup:** no Docker. That led to dynalite (an in-memory DynamoDB) and a one-command `npm run dev`.
- **Upload limit:** kept 5 MB with conversion in the browser, instead of the suggested 4 MB limit on the server.
- **Region:** Mumbai (ap-south-1) instead of the recommended us-east-1.
- **Process:** I asked for a full UI design step before any code. I set a 120-minute timer for the build and told the agent to execute without stopping for approvals.

**Problems found in the AI's own output, and fixed:**

- **Wrong size limit.** The first plan said "5 MB upload" through Lambda. Claude caught that base64 makes 5 MB into about 6.7 MB, which is over Lambda's 6 MB cap. So conversion moved into the browser.
- **Raw colors in mockups.** Early canvas frames had raw hex colors. They were replaced with design tokens. The user colors were also darkened, because white initials on the first green failed the contrast check (3.3:1 against the required 4.5:1).
- **An accessibility bug caught by the E2E test.** `role="cell"` on the title link hid it as a link from screen readers. It was moved to a wrapper element.
- **A real sync bug caught by the E2E test.** The collaborative editor was created before the live state arrived, so it wrote an empty starting paragraph into the shared document. Even a viewer's browser tried to send an edit. Fixed in two ways: the editor is now created only after the state loads, and viewers never send edits.
- **A production-only bug found by running the browser test against AWS.** On the live site, Bob saw "Bold from" but not " Alice". CloudWatch showed the live-edit Lambda being throttled (22 times), because my account allows only 10 Lambdas running at once and every keystroke was its own call. Fixed in three ways:
  - The client now batches edits (every 200 ms) and presence updates (every 300 ms).
  - It sends its full state as a self-healing resync 2 s after typing stops.
  - The Lambdas got more memory.

  After the fix, a warm run had 0 throttles and used 15 calls instead of one per keystroke, and the live browser test passes.
- **A stale title, found while checking the walkthrough video frame by frame.** The Share dialog said "Untitled document" after the doc was renamed, because it used the title from when the page loaded. Now the dialog gets the current title, and the browser test checks this.
- **An encoding slip.** A PowerShell edit re-saved a file in the wrong encoding, which broke "—" and "…". The browser test caught it, and the file was repaired.

## How I verified correctness, UX quality and reliability

- **40 automated tests** (`npm test`): the access matrix, 409 conflicts, schema and link checks, the import converters, and realtime rules (a stranger is refused, viewer edits are dropped, compaction works, a removed user is disconnected).
- **2 browser tests** (`npm run test:e2e`, Playwright on Edge). In the first, Alice creates, renames and formats a doc, then shares it with Bob. The Share dialog must show the current title. Bob sees the doc as Editor, his typing appears live in Alice's tab, and Alice deletes the doc. The second checks that a viewer gets a read-only doc.
- **The same browser tests against the live AWS site** (`PW_BASE_URL=https://main.d311axgebfyym1.amplifyapp.com npm run test:e2e`). Both pass. Running them is how the throttling bug was found.
- **CloudWatch metrics** after the fix: 0 throttles and 0 errors on the live-edit Lambda during a warm run.
- **Manual checks in the browser:** two users in two tabs, live cursors and presence, and "Access removed" when the owner removes someone mid-session.
- **The walkthrough recording** of the live site, checked frame by frame. That check found the stale Share dialog title.
- **Design checks:** every text color was checked for contrast, and screens were compared against the approved pictures in `design/screens/`.
- `sam validate --lint` on the infrastructure template, and `tsc` type checks on both packages.

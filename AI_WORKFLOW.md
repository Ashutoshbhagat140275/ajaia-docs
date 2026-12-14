# AI workflow note

> **Draft:** Claude prefilled the facts. Lines marked ✍️ need **your own words** before you submit. Delete this note when done.

## Tools used

- **Claude Code (Claude desktop app, Code tab)**, as the main coding agent. It did requirements, spec, UI design, code and tests in one session, with no sub-agents.
- **Claude artifacts** for the design work: a look-and-feel directions page, a Design System, and a screens canvas with a clickable demo.
- ✍️ _Any other tools you used (for example ChatGPT, Copilot, Loom)._

## How the work was structured

1. **Requirement gathering:** 7 rounds of tick-box questions. Result: `requirements/`.
2. **Technical spec:** stack, data model, API, a phased build plan with "done when" checks, and an agent playbook. Result: `spec/`.
3. **UI design:** 3 directions, then a design system with tokens, then 3 editor layouts, then 29 screens. Each screen was reviewed module by module, and each has a PNG. Result: `design/`, `spec/08-ui-design.md`.
4. **Build:** time-boxed to 120 minutes. Core first, then live editing, then deploy files.

## Where AI materially sped things up

- Turning the brief into a precise spec: the access-rule table, data model, API errors and build plan.
- Boilerplate-heavy parts: DynamoDB repos, the SAM template, the Tailwind token file, and the test matrix.
- The live-editing protocol (Yjs over API Gateway WebSocket) and its local twin, written against one handler interface.
- ✍️ _Your own example of where it saved you time._

## AI output I changed or rejected

These are recorded from the session:

- **Wrong size limit.** The first plan said "5 MB upload" through Lambda. Claude caught that base64 makes 5 MB into about 6.7 MB, which is over Lambda's 6 MB cap. So conversion moved into the browser.
- **Raw colors in mockups.** Early canvas frames had raw hex colors. They were replaced with design tokens. The user colors were also darkened, because white initials on the first green failed the contrast check (3.3:1 against the required 4.5:1).
- **An accessibility bug caught by the E2E test.** `role="cell"` on the title link hid it as a link from screen readers. It was moved to a wrapper element.
- **A real sync bug caught by the E2E test.** The collaborative editor was created before the live state arrived, so it wrote an empty starting paragraph into the shared document. Even a viewer's browser tried to send an edit. Fixed in two ways: the editor is now created only after the state loads, and viewers never send edits.
- **A production-only bug found by running the browser test against AWS.** On the live site, Bob saw "Bold from" but not " Alice". CloudWatch showed the live-edit Lambda being throttled (22 times), because this account allows only 10 Lambdas running at once and every keystroke was its own call. Fixed in three ways: the client now batches edits (200 ms) and presence updates (300 ms); it sends its full state as a self-healing resync 2 s after typing stops; and the Lambdas got more memory. After the fix, a warm run had 0 throttles and used 15 calls instead of one per keystroke, and the live browser test passes.
- **A stale title, found while checking the walkthrough video frame by frame.** The Share dialog said "Untitled document" after the doc was renamed, because it used the title from when the page loaded. Now the dialog gets the current title, and the browser test checks this.
- **An encoding slip.** A PowerShell edit re-saved a file in the wrong encoding, which broke "—" and "…". The browser test caught it, and the file was repaired.
- ✍️ _Anything you overrode yourself (choices in the tick rounds, design feedback, scope cuts)._

## How I verified correctness, UX quality and reliability

- **40 automated tests** (`npm test`): the access matrix, 409 conflicts, schema and link checks, the import converters, and realtime rules (a stranger is refused, viewer edits are dropped, compaction works, a removed user is disconnected).
- **2 browser tests** (`npm run test:e2e`, Playwright on Edge). In the first, Alice creates and formats a doc and shares it with Bob, Bob sees it as Editor, and Bob's typing appears live in Alice's tab. The second checks that a viewer gets a read-only doc.
- **Manual checks in the browser:** two users in two tabs, live cursors and presence, and "Access removed" when the owner removes someone mid-session.
- **Design checks:** every text color was checked for contrast, and screens were compared against the approved pictures in `design/screens/`.
- `sam validate --lint` on the infrastructure template, and `tsc` type checks on both packages.
- ✍️ _What you checked by hand on the live URL._

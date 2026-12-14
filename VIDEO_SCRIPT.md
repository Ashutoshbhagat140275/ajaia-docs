# Walkthrough voice-over script (about 3 minutes)

Read this over `video/walkthrough.mp4`, for example in Loom with the video playing. The times match the video. Change any words to your own; the ✍️ lines are yours to fill.

| Time | Say |
|---|---|
| 0:00 | "This is Ajaia Docs, a small collaborative editor I built for this assignment. It's live on AWS. There are three demo users and no passwords, so reviewers can test sharing in seconds. Each browser tab can be a different user." |
| 0:22 | "Alice's home screen: her own documents and the ones shared with her, a title search, import and new document." |
| 0:30 | "I create a document and rename it. It autosaves. The editor is TipTap: headings, bold, italic, lists, links and alignment. The design came from a design system I set up first, so every color and size is a token." |
| 0:48 | "Sharing is owner-only. I add Bob as an Editor and Carol as a Viewer. The important part: these rules are enforced on the server, with one access function used everywhere. If you have no access, you get a 404, so you can't even tell the document exists." |
| 1:06 | "Now Bob opens the same document in another browser. You see his avatar and his named cursor, and his text appears live. That's Yjs over an API Gateway WebSocket, with Lambda and DynamoDB behind it." |
| 1:30 | "Import: I drop in a Markdown file. It's converted in the browser, cleaned, and the server checks it against the editor's schema. So scripts or unsafe links can't be stored. Word, text and HTML files work the same way." |
| 1:52 | "Switching to Bob: the plan is under Shared with me with his Editor role. He can write, but can't rename, share or delete." |
| 2:00 | "Carol is a Viewer: no toolbar, read-only, but she still sees changes live." |
| 2:08 | "And the owner can delete. Everyone it was shared with loses access." |
| 2:22 | "Key decisions: access enforced on the server; content stored as checked JSON, never HTML; and a version check, plus append-only live edits, so nobody's work is silently overwritten." |
| 2:32 | "What I cut on purpose: real login, attachments, comments, version history and a phone layout. I went deep on editing, sharing and live sync instead." |
| 2:43 | "How I used AI: Claude Code took this from requirements, to a spec, to a design, to code and tests. ✍️ *Say what you reviewed or changed yourself.* One real example: running the browser tests against AWS showed lost keystrokes. That was this account's 10-Lambda limit, so I added batching and a self-healing resync." |
| 3:04 | "The stack is React, TipTap and Tailwind on Amplify, Express on Lambda, a WebSocket API with Yjs, and DynamoDB. There are 40 automated tests plus browser tests that run against the live site. Thanks for watching." |

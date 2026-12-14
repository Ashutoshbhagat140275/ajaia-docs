# 02 - Data Model

DynamoDB (a key-value database: you look rows up by their key, not by any column).
Table names get a prefix from `TABLE_PREFIX` (`ajaia-docs-Documents` on AWS, `local-Documents` locally).
All times are ISO strings (`2026-12-14T10:00:00.000Z`). IDs are UUIDs (`crypto.randomUUID()`).

## Overview

    SEEDED_USERS (in code)
        1 ──owns──* Documents 1──* Shares *──1 SEEDED_USERS
                        1
                        ├──* DocUpdates   (live edits, M6)
                        └──* Connections  (open WebSockets, M6)

| Table | Key | Indexes (GSI = extra way to look rows up) |
|---|---|---|
| Documents | `docId` | `byOwner` (PK `ownerId`, SK `updatedAt`) |
| Shares | `docId` + `userId` | `byUser` (PK `userId`, SK `docId`) |
| DocUpdates | `docId` + `updateId` | none |
| Connections | `connectionId` | `byDoc` (PK `docId`, SK `connectionId`); TTL on `ttl` |

## Seeded users (in code)
`shared/src/users.ts` → `SEEDED_USERS`. No users table (fixed list, nobody signs up).

| userId | name | email | color |
|---|---|---|---|
| `u_alice` | Alice Rao | alice@ajaia.test | `alice` |
| `u_bob` | Bob Mehta | bob@ajaia.test | `bob` |
| `u_carol` | Carol Diaz | carol@ajaia.test | `carol` |

`color` is a key into the design tokens (`user-alice` = `#1d4ed8`, `user-bob` = `#15803d`, `user-carol` = `#be185d`, darkened so white initials pass 4.5:1). It is used for avatars and live cursors.

**Seed data** (`scripts/seed.ts`, safe to re-run; fixed IDs, uses put-if-not-exists):
- `doc_welcome` "Welcome to Ajaia Docs", owner `u_alice`, content with a heading, a list and bold/italic text.
- Shares: `doc_welcome` → `u_bob` editor, `u_carol` viewer.
- `doc_bob_notes` "Bob's meeting notes", owner `u_bob`, not shared (shows a doc Alice can't see).

## Table: Documents
One row = one document.

| Column | Type | Required | Notes |
|---|---|---|---|
| docId | string | yes | Key. UUID (seed docs use fixed IDs). |
| ownerId | string | yes | A `SEEDED_USERS` userId. Never changes. |
| title | string | yes | Trimmed, 1–200 chars. Default "Untitled document". |
| content | string | yes | TipTap JSON **as a string** (see Document content format). ≤ 350 KB. |
| version | number | yes | Starts at 1. +1 on every content save over HTTP. Used for the 409 check. |
| source | string | yes | One of: `blank`, `import`, `seed`. |
| createdAt | string | yes | |
| updatedAt | string | yes | Changes on rename, content save, live edit. GSI sort key. |
| liveSeeded | boolean | no | `true` once Yjs state was created from `content` (M6). |

**Access**
| Role | Read | Create | Change | Delete |
|---|---|---|---|---|
| owner | yes | yes (any signed-in user creates their own) | title + content | yes |
| editor | yes | – | content only | no |
| viewer | yes | – | no | no |
| none | no (404) | – | no | no |

## Table: Shares
One row = one person's access to one document. The owner has **no** Shares row (ownership comes from `Documents.ownerId`).

| Column | Type | Required | Notes |
|---|---|---|---|
| docId | string | yes | Key (partition). |
| userId | string | yes | Key (sort). Never the owner. |
| role | string | yes | One of: `viewer`, `editor`. |
| grantedBy | string | yes | Owner's userId. |
| createdAt | string | yes | |
| updatedAt | string | yes | Changes when the role changes. |

**Access**
| Role | Read | Create | Change | Delete |
|---|---|---|---|---|
| owner | all rows of their doc | yes | role | yes |
| editor / viewer | only "my role" (via GET document) | no | no | no |

Deleting a document deletes all its Shares rows (and DocUpdates rows).

## Table: DocUpdates
One row = one Yjs update (a small binary "diff" from one live edit), or one compacted state. Rows are **never overwritten**.

| Column | Type | Required | Notes |
|---|---|---|---|
| docId | string | yes | Key (partition). |
| updateId | string | yes | Key (sort). `<epochMs padded 13>#<random 8>`; sortable, unique. |
| data | binary | yes | Yjs update bytes. |
| userId | string | yes | Who made it (`system` for seeding/compaction). |
| kind | string | yes | One of: `update`, `seed`, `compacted`. |
| createdAt | string | yes | |

**Access:** only server code (ws handlers, live-state route). Browsers never read it directly.
Merge rule: the state of a doc = `Y.mergeUpdates(all rows' data)`. Order doesn't matter.

## Table: Connections
One row = one open WebSocket.

| Column | Type | Required | Notes |
|---|---|---|---|
| connectionId | string | yes | Key. From API Gateway (or the local ws server). |
| docId | string | yes | GSI `byDoc`. |
| userId | string | yes | |
| role | string | yes | One of: `owner`, `editor`, `viewer` (checked at connect). |
| connectedAt | string | yes | |
| ttl | number | yes | Epoch seconds, now + 2 h. DynamoDB deletes expired rows on its own. |

**Access:** only ws handlers.

## Document content format
- TipTap JSON: `{ "type": "doc", "content": [ ... ] }`.
- Allowed nodes and marks = `editorExtensions` in `shared/src/editor.ts` (TipTap v3):
  StarterKit (paragraph, heading levels 1–3, bulletList, orderedList, listItem, codeBlock, blockquote, hardBreak, horizontalRule, bold, italic, strike, code; in v3 it also contains **Underline** and **Link** — configure Link there with `openOnClick: false`, protocols http/https/mailto), TextAlign (heading, paragraph). In M6 the web editor adds Collaboration + CollaborationCaret (called CollaborationCursor in TipTap v2) and turns off StarterKit's own undo history (`undoRedo: false`), because Yjs has its own undo.
- Stored as a string, because DynamoDB maps allow only 32 levels of nesting and deep lists can go past that.
- Limit: `MAX_CONTENT_BYTES = 350_000` (UTF-8 bytes of the string).

## Access rules
`shared/src/access.ts` — the single source of truth, used by the HTTP routes and the ws handlers.

    type Role = "owner" | "editor" | "viewer";
    type Action = "read" | "edit" | "rename" | "share" | "delete" | "liveJoin" | "liveEdit";
    can(role: Role | null, action: Action): boolean

| Action | owner | editor | viewer | null (no access) |
|---|---|---|---|---|
| read | ✅ | ✅ | ✅ | ❌ |
| edit (HTTP content save) | ✅ | ✅ | ❌ | ❌ |
| rename | ✅ | ❌ | ❌ | ❌ |
| share (add / change role / remove, list shares) | ✅ | ❌ | ❌ | ❌ |
| delete | ✅ | ❌ | ❌ | ❌ |
| liveJoin | ✅ | ✅ | ✅ | ❌ |
| liveEdit (send Yjs updates) | ✅ | ✅ | ❌ | ❌ |

`getRole(userId, docId)` in `api/src/services/access.ts`: `owner` if `Documents.ownerId === userId`; else the Shares row's `role`; else `null`. If the document doesn't exist → `null`.

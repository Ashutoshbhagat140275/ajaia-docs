# 08 - UI Design

The design for every screen in `04-screens.md`. **Build agents: read only your screen's section, and open only its picture(s).**

## Overview
- Design System: https://claude.ai/artifact/FV33kMfuTcYrgFYWNUJcKa (source `design/ds/project/`). Tokens code: `web/src/styles/tokens.css`. Use tokens, never raw colors or sizes.
- Screens: https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr (one canvas, one page per module). Pictures are in `design/screens/` (index: `design/screens/README.md`).
- Direction: **Quiet monochrome** (house style). Black and white carry the UI, warm amber marks only active states, and headings are serif (Cormorant Garamond) over Inter. Theme: light only. First device: laptop (1280), still usable on a tablet.
- Clickable main flow: https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#play-Login (Alice → Documents → Editor → Share → Done → Switch user → Bob → Shared with me → Editor - Live).

## How to build it in code
- Tailwind v4 utilities from `web/src/styles/tokens.css`: `bg-surface`, `text-ink`, `text-muted`, `border-line`, `border-line-strong`, `bg-accent-soft text-accent-ink`, `rounded-sm/md/full`, `shadow-pop`, `shadow-dialog`, `font-serif`, `text-page-title`, `text-doc-title`, `text-body`, `text-meta`, `text-label`, `text-section-label uppercase`, `h-control-md`, `h-header`, `max-w-paper`, `max-w-content`. The default Tailwind palette is switched off on purpose.
- Fonts: in `web/index.html`, add a Google Fonts `<link>` for Inter 400/500/600 and Cormorant Garamond 500/600.
- Icons: **lucide-react** (new library: a small, tree-shaken icon set that matches the design's 1.75 stroke). Use `strokeWidth={1.75}` and size 16–18. Names: FileText, Search, Plus, Upload, MoreHorizontal, X, Check, AlertTriangle, ChevronLeft, Undo2, Redo2, List, ListOrdered, Code, Link, AlignLeft, AlignCenter, AlignRight, Share2, Trash2, Users, Lock.
- Components to make in `web/src/components/` (the design's names, from the Design System's `components/` folder): Button (primary / secondary / ghost / danger, sm), IconButton, TextField, SelectField, Tabs, Avatar, RoleBadge, SaveStatus, LiveStatus, PresenceBar, AppHeader, DocumentTable + DocumentRow, RowMenu, EditorToolbar, Dialog, Toast, Banner, EmptyState, Skeleton. The exact CSS for each (padding, sizes, states) is in `design/ds/project/components/bundle.css` (`ad-*` classes). Copy those values into Tailwind classes.
- User colors: `SEEDED_USERS[].color` is `alice` / `bob` / `carol`, which maps to `bg-user-alice` and so on, for avatars and live cursors.

## Layout patterns
- **App header** on every signed-in screen: 56px tall, `surface`, hairline below. The serif "Ajaia Docs" wordmark with an amber dot is on the left (a placeholder logo). The avatar, name and ghost "Switch user" button are on the right.
- **List pages**: content at most 1120px wide, centered, with 32px gutters. The header row has the serif page title on the left. On the right: "Import file" (secondary), then "New document" (primary), with the helper text under them. Next row: tabs on the left, a 280px search box on the right. Then a hairline-bordered table.
- **Editor**: a title bar (back, editable serif title + "Owned by …", RoleBadge, SaveStatus, LiveStatus, PresenceBar, then Share on the far right, owner only). Under it, a toolbar strip with the toolbar centered. Then the paper (max 816px) centered on `bg`, 32px below the toolbar.
- **Banners** sit between the toolbar strip and the paper, at paper width.
- **Dialogs**: 520px max, about 120px from the top, on `scrim`, with a serif title and the footer actions right-aligned.
- **Toasts**: bottom-right, 24px from the edges.
- **One primary (ink) button per view.** Amber is never a button color.
- **Tablet**: the title bar and toolbar wrap onto two lines. Nothing scrolls sideways.

---

## General rules
- Follow 04 General rules. Every screen uses the tokens and the components above.
- Focus ring: 2px `accent`, 2px offset, on every interactive element (set globally in `tokens.css`).
- Small text never goes lighter than `muted` (#6b6b6b). All pairs pass 4.5:1.
- "Sample document and names." under content is for the mockups only. **Do not build it.**

## M1 - Users & session

### Screen: User switcher (`/login`)
- **Frames:** User switcher, User switcher - Can't reach the server. https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#artboard-Login
- **Layout:** An app header with only the wordmark. The content column is 880px, starting 96px from the top. It has a serif page title "Pick a demo user", a muted line, then 3 equal cards in a grid (avatar md, name semibold, email muted, role-hint badge). The cards are links: the hover border is `line-strong`, plus the focus ring.
- **Hints:** Alice "Owns the Welcome doc" (Owner badge), Bob "Editor on Welcome" (Editor badge), Carol "Viewer on Welcome" (View only badge style). Footer line: "You can switch user at any time from the top bar."
- **Components:** AppHeader (wordmark only), Avatar md, RoleBadge styles, Banner (danger) + Button secondary "Retry".
- **States:** default, can't reach the server (a danger-soft panel replaces the cards).
- **Pictures:** `design/screens/m1-users-session/user-switcher.png`, `design/screens/m1-users-session/user-switcher-can-t-reach-the-server.png`

## M2 - Documents

### Screen: Editor (`/d/:docId`)
- **Frames:** Editor, Editor - New document, Editor - Save states, Editor - Changed elsewhere, Editor - Not found. https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#page-m2-documents
- **Layout:** Layout pattern "Editor" above. The title is an `<input>` styled as `text-doc-title`, with a transparent border, a `line-strong` border on hover and the focus ring on focus. A new document selects the "Untitled document" title (accent-soft highlight) and shows the placeholder "Start typing…" in `muted`.
- **Toolbar** (EditorToolbar): Undo, Redo | style select (Normal text, Heading 1–3) | B, I, U, S, inline code | bulleted, numbered, code block | link | align left/center/right. Active = `surface-muted` + 2px amber underline. Hidden for viewers.
- **Paper text:** h1 `doc-h1` serif, h2 `doc-h2` serif, h3 `doc-h3` sans, paragraphs `doc-body`, links `accent` underlined, inline code `surface-muted` chip, text selection `accent-soft`.
- **Components:** AppHeader, IconButton (back), RoleBadge, SaveStatus, Button primary + Share2 icon, EditorToolbar, Banner (warning), EmptyState (Lock icon).
- **States:** saved, saving (spinner), save failed – retrying, save failed – Retry (link button), changed elsewhere (warning banner + Reload; the toolbar and paper are faded to 45%/60% and not editable), not found (EmptyState "Document not found" + "Document not found or you don't have access." + Back to documents).
- **Pictures:** `design/screens/m2-documents/editor.png`, `design/screens/m2-documents/editor-new-document.png`, `design/screens/m2-documents/editor-save-states.png`, `design/screens/m2-documents/editor-changed-elsewhere.png`, `design/screens/m2-documents/editor-not-found.png`

## M3 - Documents list

### Screen: Documents (`/`)
- **Frames:** Documents, Shared with me, Empty, Shared with me empty, No search match, Loading, Couldn't load, Row menu, Delete confirm. https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#page-m3-documents-list
- **Layout:** Layout pattern "List pages" above. Tabs show counts (`My documents 3`, `Shared with me 0`). The table columns are Title (file icon + title, ink 500) · Owner (avatar + name, "You" for yourself) · Your role (RoleBadge) · Last edited (`meta`, exact time on hover) · ⋯ (owners only). The header row uses `section-label`. Rows are 56px with a `surface-muted` hover, and the title is the link.
- **Components:** AppHeader, Button (secondary Import file + Upload icon, primary New document + Plus icon), Tabs, TextField (search), DocumentTable/DocumentRow, RowMenu (Open, Delete in danger), Dialog (danger confirm), EmptyState, Skeleton, Banner (danger) + Retry.
- **States:** default, shared tab (Bob), empty ("No documents yet" + both buttons), shared empty ("Nothing shared with you yet", Users icon), no match ("No documents match “budget”", Search icon), loading (4 skeleton bars in the table card), couldn't load (danger banner + Retry), row menu open, delete confirm ("Delete “Q1 planning notes”?", Cancel ghost + Delete danger).
- **Pictures:** `design/screens/m3-documents-list/documents.png`, `design/screens/m3-documents-list/documents-shared-with-me.png`, `design/screens/m3-documents-list/documents-empty.png`, `design/screens/m3-documents-list/documents-shared-with-me-empty.png`, `design/screens/m3-documents-list/documents-no-search-match.png`, `design/screens/m3-documents-list/documents-loading.png`, `design/screens/m3-documents-list/documents-couldn-t-load.png`, `design/screens/m3-documents-list/documents-row-menu.png`, `design/screens/m3-documents-list/documents-delete-confirm.png`

## M4 - File import

### Component: Import button (on Documents screen)
- **Frames:** Import button - Importing, Imported, Errors. https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#page-m4-file-import
- **Layout:** A secondary button "Import file" (Upload icon) to the left of New document. The helper text "Supports .txt, .md, .docx, .html — up to 5 MB" sits in `meta`, right-aligned under both buttons. While importing, the button is disabled with a spinner and "Importing…". On success, the new doc opens in the Editor and a success toast "Imported <file name>" shows.
- **Components:** Button secondary, Toast (success / error).
- **States:** idle, importing, imported, and 5 error toasts (they stay until dismissed): wrong type, over 5 MB, no text, corrupt .docx, too large after conversion (413).
- **Pictures:** `design/screens/m4-file-import/import-button-importing.png`, `design/screens/m4-file-import/import-button-imported.png`, `design/screens/m4-file-import/import-button-errors.png`

## M5 - Sharing

### Dialog: Share (`ShareDialog`, from the Editor)
- **Frames:** Share dialog, Share dialog - Unknown email, Share dialog - Only you, Editor - Editor role, Editor - View only. https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#page-m5-sharing
- **Layout:** Dialog titled “Share “<title>””. First row: the email input (label "Add people by email", suggestions from a datalist of the other users) + role select (Editor/Viewer, 120px) + primary **Add** (disabled while empty). Then the section-label "People with access": the owner row (avatar md, name, "email · You", "Owner" muted), then one row per share (avatar, name, email, a compact role select, × remove). A muted note under it. Footer: secondary **Done**.
- **Role views:** an Editor sees "Owned by Alice Rao" under a plain (not editable) title, an Editor badge, and no Share button. A Viewer gets no toolbar, a "View only" badge, and a neutral banner "View only — you'll see changes live." above the paper.
- **Components:** Dialog, TextField, SelectField, Button, Avatar, RoleBadge, Banner (neutral), Toast (success messages from 04).
- **States:** default, unknown email (error under the input, input border `danger`), only you ("Only you have access."), editor view, viewer view.
- **Pictures:** `design/screens/m5-sharing/share-dialog.png`, `design/screens/m5-sharing/share-dialog-unknown-email.png`, `design/screens/m5-sharing/share-dialog-only-you.png`, `design/screens/m5-sharing/editor-editor-role.png`, `design/screens/m5-sharing/editor-view-only.png`

## M6 - Live editing

### Editor changes when live editing is on
- **Frames:** Editor - Live, Connecting, Reconnecting, Offline, Access removed. https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr#page-m6-live-editing
- **Layout:** In the title bar after SaveStatus come LiveStatus ("● Live" in `success`, "Reconnecting…" in `warning`, "Offline"/"Connecting…" in `muted`), then the PresenceBar (24px avatars with a 2px surface ring, overlapping 6px, yourself first, "+N" after 4). Cursors are a 2px bar in the user's color with a name label (white 11px semibold on the user color) above it.
- **Components:** LiveStatus, PresenceBar, caret label (`.ad-caret` in bundle.css; set the CollaborationCaret `render` to the same markup), Skeleton, Banner (danger), EmptyState (Lock icon).
- **States:** live, connecting (skeleton paper, no save status), reconnecting, offline (danger banner "You're offline. Changes can't be saved until you reconnect.", faded toolbar and paper, read-only), access removed (EmptyState "Access removed" + "Your access to this document was removed." + Back to documents).
- **Pictures:** `design/screens/m6-live-editing/editor-live.png`, `design/screens/m6-live-editing/editor-connecting.png`, `design/screens/m6-live-editing/editor-reconnecting.png`, `design/screens/m6-live-editing/editor-offline.png`, `design/screens/m6-live-editing/editor-access-removed.png`

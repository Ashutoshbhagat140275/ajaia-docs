# Ajaia Docs

Ajaia Docs is a small editor where a team writes documents and shares them. The look is **quiet and editorial**. Black and white carry the interface. A single warm amber marks what is active. Serif headings make documents feel like real writing, not like a form.

## The feel in plain words

- **Calm.** There is lots of white space. 1px hairlines divide things. There are no shadows on cards.
- **Writing first.** The editor is a white paper sheet (`paper-width`, 816px) on the `bg` shell. Toolbars and status stay small and grey, so the text stands out.
- **One accent, used sparingly.** `accent` (amber) only appears on: the active tab strip, the brand dot, focus rings, links inside documents, and the active toolbar underline. Primary buttons are **ink**, never amber.

## Content voice

- Sentence case everywhere: "New document", "Shared with me", "Edited 5 min ago".
- Buttons start with a verb. Messages are one plain sentence with no exclamation marks: "Shared with Bob Mehta as Editor".
- Roles are always written **Owner**, **Editor** and **View only** (from spec/02 Access rules).
- Errors say what happened and what to do: "No user with that email. Try alice@, bob@ or carol@ajaia.test."

## Color

| Token | Use |
|---|---|
| `bg` | App shell behind everything |
| `surface` | Cards, tables, header, editor paper, dialogs |
| `surface-muted` | Hover, active toolbar button, skeletons |
| `line` / `line-strong` | Hairline dividers / control borders (3:1) |
| `ink` / `body` / `muted` | Headings and primary fill / body text / secondary text |
| `accent`, `accent-soft`, `accent-ink` | Active states; Editor badge |
| `success`, `warning`, `danger` (+ `-soft`, `-ink`) | Live · Reconnecting / conflict banner · errors and delete |
| `user-alice`, `user-bob`, `user-carol` | Each seeded user's avatar and live cursor |

All text pairs pass 4.5:1. Control borders and focus rings pass 3:1. The status colors also differ in lightness and always come with a word ("Live", "Reconnecting…"), so color is never the only signal.

## Type

- **Cormorant Garamond** (serif, 600) for page titles, the document title, document Heading 1 and Heading 2, and dialog titles. Its letter spacing is slightly tight.
- **Inter** for everything else: UI text (`body` 15px), document text (`doc-body` 16/28), labels and meta (13px).
- The house motif is the **section label**: 12px, all-caps, letter spacing 0.14em, in `muted`. It goes above groups ("PEOPLE WITH ACCESS") and table headers. Never use it for sentences.
- Fonts come from Google Fonts: Inter 400/500/600 and Cormorant Garamond 500/600.

## Space, shape, depth

- 4px base spacing: `space-1` (4px) up to `space-12` (48px). Page gutters are `space-8`. Cards use `space-4`. Dialogs use `space-6`.
- Corners: `radius-sm` (4px) for buttons, badges and inputs; `radius-md` (6px) for cards, tables, dialogs and the paper; `radius-full` for avatars only.
- Depth: hairlines first. `shadow-pop` is only for menus and toasts. `shadow-dialog` is only for dialogs.

## Iconography

Simple 24px stroke icons, 1.75 stroke, round ends, drawn in `currentColor`. In the app, use **lucide-react** icons with the same stroke (see the Icon component for the list). Never use emoji as icons.

## Logo

There is no logo yet. The wordmark is "Ajaia Docs" in Cormorant Garamond 600 with an 8px amber dot before it (AppHeader). **This is a placeholder.**

## Layout patterns

Chosen from the editor layout options (Option A, "Classic"). Every screen follows these.

- **App header** (AppHeader, `header-h` 56px, `surface`, hairline below) on every signed-in screen: the wordmark on the left; the avatar, name and "Switch user" on the right.
- **List pages** (Documents): the content is centered at `content-max` (1120px) with `space-8` gutters. The page header row has the `page-title` on the left and actions on the right: the primary button ("New document") last, a secondary button ("Import file") before it, and the import helper text under them in `meta`. Under that, Tabs on the left and Search on the right on one line, then the DocumentTable.
- **Editor**: a **title bar** (`surface`, hairline below) holds, in this order: back, the editable title (`doc-title`, with "Owned by …" in `meta` under it when you are not the owner), the RoleBadge, SaveStatus, LiveStatus, PresenceBar, and **Share** (primary, owner only) at the far right. Under it, a **toolbar strip** (`surface`, hairline below) with the EditorToolbar centered. Then the **paper** (`paper-width` 816px) centered on `bg`, with `space-8` above it.
- **Banners** (conflict, view only, offline) sit between the toolbar strip and the paper, at paper width.
- **Dialogs**: 520px max, centered on `scrim`, with a serif title, actions right-aligned in the footer, and the primary or danger action last.
- **Toasts**: bottom-right, `space-6` from the edges, stacked upward.
- **One primary (ink) button per view.** Everything else is secondary (outlined) or ghost.
- **Narrow screens (tablet)**: the title bar wraps. Title and Share stay on the first line, and the statuses move to a second line. The toolbar wraps onto two rows.

## Components

Buttons, fields, tabs, avatars, badges, statuses, the header, document rows and table, the editor toolbar, dialog, toast, banner, empty state and skeleton. They live in `components/bundle.js` as `window.AjaiaDocs`. In the real app they are rebuilt as React + Tailwind components using the tokens file `web/src/styles/tokens.css`.

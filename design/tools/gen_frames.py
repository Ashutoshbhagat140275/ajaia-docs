"""Generate Ajaia Docs canvas artboards (M2-M6) from shared parts. Usage: python gen_frames.py <project dir>"""
import json, sys, pathlib

OUT = pathlib.Path(sys.argv[1])
USERS = {
    "alice": ("Alice Rao", "AR", "alice@ajaia.test"),
    "bob": ("Bob Mehta", "BM", "bob@ajaia.test"),
    "carol": ("Carol Diaz", "CD", "carol@ajaia.test"),
}
ICON = {
    "back": "M15 6l-6 6l6 6", "check": "M5 12l5 5l9-10", "alert": "M12 8v5 M12 16h.01 M12 3l9 17H3z",
    "share": "M16 8a3 3 0 1 0 0-.01 M8 12a3 3 0 1 0 0-.01 M16 16a3 3 0 1 0 0-.01 M10.6 10.7l2.8-1.4 M10.6 13.3l2.8 1.4",
    "plus": "M12 5v14 M5 12h14", "upload": "M12 16V4 M7 9l5-5l5 5 M5 20h14", "search": "M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14z M16.5 16.5L21 21",
    "doc": "M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6", "more": "M5 12h.01 M12 12h.01 M19 12h.01", "close": "M6 6l12 12 M18 6L6 18",
    "trash": "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13", "users": "M9 11a4 4 0 1 0 0-.01 M2 20a7 7 0 0 1 14 0 M16 4a4 4 0 0 1 0 8 M22 20a7 7 0 0 0-4-6.3",
    "lock": "M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3",
    "undo": "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3", "redo": "M15 14l5-5l-5-5 M20 9H10a6 6 0 0 0 0 12h3",
    "ul": "M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01", "ol": "M10 6h10 M10 12h10 M10 18h10 M4 5l1-1v4 M4 14h2l-2 3h2",
    "codeblock": "M8 8l-4 4l4 4 M16 8l4 4l-4 4",
    "link": "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1 M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
    "left": "M4 6h16 M4 10h10 M4 14h16 M4 18h10", "center": "M4 6h16 M7 10h10 M4 14h16 M7 18h10", "right": "M4 6h16 M10 10h10 M4 14h16 M10 18h10",
}


def ic(name, size=None):
    s = f' width="{size}" height="{size}"' if size else ""
    return (f'<svg viewBox="0 0 24 24"{s} fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true"><path d="{ICON[name]}"></path></svg>')


def av(u, md=False, title=None):
    name, ini, _ = USERS[u]
    t = f' title="{title}"' if title else ""
    return f'<span class="ad-av{" ad-av-md" if md else ""} ad-av-{u}" role="img" aria-label="{name}"{t}>{ini}</span>'


def page(title, body, h=900, extra_css=""):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/ajaiadocs/tokens.css">
<link rel="stylesheet" href="ds/ajaiadocs/components/bundle.css">
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&amp;family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
a{{color:var(--accent)}}a:hover{{color:var(--accent-ink)}}
a.ad-btn,a.ad-iconbtn,a.ad-row-title,a.ad-brand{{text-decoration:none}}
a.ad-row-title{{color:var(--ink)}}
{extra_css}</style>
</helmet>
<div style="position: relative; min-height: {h}px; background: var(--bg); color: var(--body); font-family: var(--font-sans); display: flex; flex-direction: column;">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
"""


def header(u, home="DocumentsMine.dc.html", switch="Login.dc.html"):
    name = USERS[u][0]
    return (f'<header class="ad-header"><a class="ad-brand" href="{home}">Ajaia Docs</a>'
            f'<div class="ad-me">{av(u, True)}{name}<a class="ad-btn ad-btn-ghost ad-btn-sm" href="{switch}">Switch user</a></div></header>')


SAVE = {
    "saved": f'<span class="ad-status" role="status">{ic("check")}Saved</span>',
    "saving": '<span class="ad-status" role="status"><span class="ad-spin" aria-hidden="true"></span>Saving…</span>',
    "failed": '<span class="ad-status ad-status-failed" role="status">Save failed – retrying</span>',
    "failed-final": '<span class="ad-status ad-status-failed" role="status">Save failed – <button class="ad-linkbtn" type="button">Retry</button></span>',
    "conflict": '<span class="ad-status ad-status-failed" role="status">Changed elsewhere – <button class="ad-linkbtn" type="button">Reload</button></span>',
}
LIVE = {
    "live": '<span class="ad-status ad-status-live" role="status"><span class="ad-dot" aria-hidden="true"></span>Live</span>',
    "reconnecting": '<span class="ad-status ad-status-reconnecting" role="status"><span class="ad-dot" aria-hidden="true"></span>Reconnecting…</span>',
    "offline": '<span class="ad-status ad-status-offline" role="status"><span class="ad-dot" aria-hidden="true"></span>Offline</span>',
    "connecting": '<span class="ad-status ad-status-offline" role="status"><span class="ad-spin" aria-hidden="true"></span>Connecting…</span>',
}
ROLE = {"owner": "Owner", "editor": "Editor", "viewer": "View only"}


def presence(people):
    out = "".join(av(p, title=f'{USERS[p][0]}{" (You)" if i == 0 else ""}') for i, p in enumerate(people))
    return f'<span class="ad-presence" aria-label="{len(people)} people in this document">{out}</span>'


def titlebar(title="Welcome to Ajaia Docs", role="owner", save="saved", live=None, people=None, owner=None,
             share_href="ShareDialog.dc.html", back="DocumentsMine.dc.html", title_style=""):
    if role == "owner":
        t = (f'<label class="ad-sr" for="doc-title">Document title</label>'
             f'<input id="doc-title" class="doc-title" value="{title}" style="border: 1px solid transparent; border-radius: var(--radius-sm); '
             f'padding: 0 var(--space-1); margin-left: calc(-1 * var(--space-1)); background: transparent; color: var(--ink); min-width: 0;{title_style}">')
    else:
        t = f'<h1 class="doc-title" style="margin: 0; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{title}</h1>'
    if owner:
        t += f'<span class="meta" style="color: var(--muted);">Owned by {USERS[owner][0]}</span>'
    parts = [f'<a class="ad-iconbtn" href="{back}" aria-label="Back to documents">{ic("back")}</a>',
             f'<div style="display: flex; flex-direction: column; flex: 1 1 320px; min-width: 0;">{t}</div>',
             f'<span class="ad-badge ad-badge-{role}">{ROLE[role]}</span>']
    if save:
        parts.append(SAVE[save])
    if live:
        parts.append(LIVE[live])
    if people:
        parts.append(presence(people))
    if role == "owner":
        parts.append(f'<a class="ad-btn ad-btn-primary" href="{share_href}">{ic("share")}Share</a>')
    return ('<div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3) var(--space-4); padding: var(--space-3) var(--space-8); '
            'background: var(--surface); border-bottom: 1px solid var(--line);">' + "".join(parts) + "</div>")


def tb(label, inner, pressed=False):
    return f'<button class="ad-tbtn" type="button" aria-label="{label}" aria-pressed="{"true" if pressed else "false"}" title="{label}">{inner}</button>'


SEP = '<span class="ad-tsep" aria-hidden="true"></span>'


def toolbar(active=("bold",), disabled=False):
    a = set(active)
    d = ' style="opacity: .45; pointer-events: none;"' if disabled else ""
    items = [tb("Undo", ic("undo")), tb("Redo", ic("redo")), SEP,
             '<label class="ad-sr" for="tb-style">Text style</label><select id="tb-style" class="ad-tselect"><option>Normal text</option><option>Heading 1</option><option>Heading 2</option><option>Heading 3</option></select>', SEP,
             tb("Bold", "<b>B</b>", "bold" in a), tb("Italic", '<i style="font-family: Georgia, serif;">I</i>', "italic" in a),
             tb("Underline", "<u>U</u>", "underline" in a), tb("Strikethrough", "<s>S</s>"),
             tb("Inline code", '<span style="font-family: ui-monospace, Consolas, monospace; font-size: 13px;">&lt;/&gt;</span>'), SEP,
             tb("Bulleted list", ic("ul"), "bullet" in a), tb("Numbered list", ic("ol")), tb("Code block", ic("codeblock")), SEP,
             tb("Link", ic("link")), SEP, tb("Align left", ic("left"), True), tb("Align center", ic("center")), tb("Align right", ic("right"))]
    return ('<div style="display: flex; justify-content: center; padding: var(--space-2) var(--space-8); background: var(--surface); border-bottom: 1px solid var(--line);">'
            f'<div class="ad-toolbar" role="toolbar" aria-label="Formatting" style="border: 0; padding: 0;"{d}>' + "".join(items) + "</div></div>")


WELCOME = """<h1>Getting started</h1>
<p>Ajaia Docs is a small editor for shared writing. Use the toolbar for <b>bold</b>, <i>italic</i>, <u>underline</u>, headings and lists. Everything saves on its own.</p>
<h2>Share with your team</h2>
<p>Open <b>Share</b> and add a teammate as an Editor or a Viewer{caret}. Editors can change the text; viewers watch the changes arrive live.</p>
<ul>
<li>Import a <code>.docx</code>, <code>.md</code>, <code>.txt</code> or <code>.html</code> file as a new document.</li>
<li>Find any document from the list with the title search.</li>
<li>Read the <a href="#">sharing guide</a> before inviting people.</li>
</ul>"""


def caret(u):
    return f'<span class="ad-caret ad-caret-{u}"><em>{USERS[u][0]}</em></span>'


def paper(content, style="", note=True, above=""):
    n = '<p class="meta" style="text-align: center; color: var(--muted); margin: var(--space-4) 0 0;">Sample document and names.</p>' if note else ""
    return (f'<main style="flex: 1; padding: var(--space-8) var(--space-8) var(--space-12); display: flex; flex-direction: column; gap: var(--space-4);">{above}'
            f'<article class="ad-paper" aria-label="Document text" style="width: 100%; box-sizing: border-box;{style}">{content}</article>{n}</main>')


def banner(tone, msg, action=""):
    return (f'<div class="ad-banner ad-banner-{tone}" role="alert" style="width: 100%; max-width: var(--paper-width); margin: 0 auto; box-sizing: border-box;">'
            f'<span>{msg}</span>{action}</div>')


def toast(tone, msg):
    icon = ic("alert") if tone == "error" else ic("check")
    close = f'<button class="ad-iconbtn" type="button" aria-label="Dismiss">{ic("close")}</button>' if tone == "error" else ""
    return (f'<div class="ad-toast ad-toast-{tone}" role="{"alert" if tone == "error" else "status"}" style="position: absolute; right: var(--space-6); bottom: var(--space-6);">'
            f'<span class="ad-toast-icon">{icon}</span><p>{msg}</p>{close}</div>')


def empty(title, text, actions="", icon="doc"):
    a = f'<div class="ad-actions">{actions}</div>' if actions else ""
    svg = ic(icon).replace("<svg ", '<svg class="ad-empty-icon" ', 1)
    return f'<div class="ad-empty">{svg}<h3>{title}</h3><p>{text}</p>{a}</div>'


BTN_NEW = f'<a class="ad-btn ad-btn-primary" href="EditorNew.dc.html">{ic("plus")}New document</a>'
BTN_IMPORT = f'<a class="ad-btn ad-btn-secondary" href="ImportImporting.dc.html">{ic("upload")}Import file</a>'


def docs_page(u, tab="mine", rows=(), counts=(3, 0), table=None, search_value="", importing=False, menu_on=None):
    imp = ('<button class="ad-btn ad-btn-secondary" type="button" disabled><span class="ad-spin" aria-hidden="true"></span>Importing…</button>'
           if importing else BTN_IMPORT)
    tabs = (f'<div class="ad-tabs" role="tablist" aria-label="Documents" style="flex: 1 1 320px;">'
            f'<a class="ad-tab" role="tab" aria-selected="{"true" if tab == "mine" else "false"}" href="DocumentsMine.dc.html" style="text-decoration: none;">My documents<span class="ad-count">{counts[0]}</span></a>'
            f'<a class="ad-tab" role="tab" aria-selected="{"true" if tab == "shared" else "false"}" href="DocumentsShared.dc.html" style="text-decoration: none;">Shared with me<span class="ad-count">{counts[1]}</span></a></div>')
    search = (f'<div class="ad-field" style="width: 280px;"><label class="ad-sr" for="q">Search by title</label><div class="ad-search">{ic("search")}'
              f'<input id="q" class="ad-input ad-input-search" placeholder="Search by title" value="{search_value}" style="width: 100%; box-sizing: border-box;"></div></div>')
    if table is None:
        body_rows = "".join(row(*r, menu_on=menu_on) for r in rows)
        table = ('<div class="ad-table" role="table" aria-label="Documents"><div class="ad-thead" role="row"><span>Title</span><span>Owner</span>'
                 '<span>Your role</span><span>Last edited</span><span class="ad-sr">Actions</span></div>' + body_rows + "</div>")
    return (header(u) +
            '<main style="flex: 1; width: 100%; max-width: var(--content-max); margin: 0 auto; box-sizing: border-box; padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-6);">'
            '<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-4);">'
            '<h1 class="page-title" style="margin: 0; color: var(--ink);">Documents</h1>'
            f'<div style="display: flex; flex-direction: column; align-items: flex-end; gap: var(--space-2);"><div style="display: flex; gap: var(--space-3);">{imp}{BTN_NEW}</div>'
            '<span class="meta" style="color: var(--muted);">Supports .txt, .md, .docx, .html — up to 5 MB</span></div></div>'
            f'<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-4);">{tabs}{search}</div>'
            f'{table}<p class="meta" style="margin: 0; color: var(--muted);">Sample documents and names.</p></main>')


def row(title, owner, role, edited, href="#", you=False, menu_on=None):
    oname = "You" if you else USERS[owner][0]
    more = (f'<button class="ad-iconbtn" type="button" aria-label="More actions for {title}">{ic("more")}</button>' if role == "owner" else "")
    menu = ""
    if menu_on == title:
        menu = (f'<div class="ad-menu" role="menu" style="position: absolute; right: 0; top: 36px; z-index: 2;"><button role="menuitem" type="button">{ic("doc")}Open</button>'
                f'<button role="menuitem" type="button" class="ad-danger">{ic("trash")}Delete</button></div>')
    return (f'<div class="ad-row" role="row"><a class="ad-row-title" role="cell" href="{href}">{ic("doc")}<span>{title}</span></a>'
            f'<div class="ad-owner" role="cell">{av(owner)}<span>{oname}</span></div>'
            f'<div role="cell"><span class="ad-badge ad-badge-{role}">{ROLE[role]}</span></div>'
            f'<div class="ad-time" role="cell">{edited}</div><div role="cell" style="position: relative;">{more}{menu}</div></div>')


ALICE_ROWS = [("Welcome to Ajaia Docs", "alice", "owner", "Edited 5 min ago", "EditorOwner.dc.html", True),
              ("Q1 planning notes", "alice", "owner", "Edited yesterday", "#", True),
              ("Interview loop checklist", "alice", "owner", "Edited 12 Dec", "#", True)]


def dialog(title, body, footer="", top=120):
    f = f'<div class="ad-dialog-foot">{footer}</div>' if footer else ""
    return ('<div style="position: absolute; inset: 0; background: var(--scrim); display: flex; justify-content: center; align-items: flex-start; '
            f'padding: {top}px var(--space-8) var(--space-8);"><div class="ad-dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t">'
            f'<div class="ad-dialog-head"><h2 id="dlg-t">{title}</h2><a class="ad-iconbtn" href="EditorOwner.dc.html" aria-label="Close">{ic("close")}</a></div>'
            f'<div class="ad-dialog-body">{body}</div>{f}</div></div>')


def person(u, right, sub=None):
    name, _, email = USERS[u]
    return (f'<div class="ad-person">{av(u, True)}<div><b>{name}</b><small>{sub or email}</small></div>{right}</div>')


def role_select(u, val):
    opts = "".join(f'<option{" selected" if o == val else ""}>{o}</option>' for o in ("Editor", "Viewer"))
    return (f'<label class="ad-sr" for="role-{u}">Role for {USERS[u][0]}</label><select id="role-{u}" class="ad-select" style="height: var(--control-sm);">{opts}</select>'
            f'<button class="ad-iconbtn" type="button" aria-label="Remove {USERS[u][0]}">{ic("close")}</button>')


def share_body(people=True, error=None, value=""):
    err = f'<span id="email-msg" class="ad-error">{error}</span>' if error else ""
    inv = ' aria-invalid="true" aria-describedby="email-msg"' if error else ""
    add = (f'<div style="display: flex; flex-direction: column; gap: var(--space-1);"><div style="display: flex; gap: var(--space-2); align-items: flex-end;">'
           f'<div class="ad-field" style="flex: 1;"><label class="ad-label" for="email">Add people by email</label>'
           f'<input id="email" class="ad-input" placeholder="name@ajaia.test" value="{value}"{inv} list="people"></div>'
           '<div class="ad-field" style="width: 120px;"><label class="ad-sr" for="role-new">Role</label><select id="role-new" class="ad-select"><option>Editor</option><option>Viewer</option></select></div>'
           f'<button class="ad-btn ad-btn-primary" type="button"{"" if value else " disabled"}>Add</button></div>{err}</div>')
    owner_row = person("alice", '<span class="meta" style="color: var(--muted);">Owner</span><span></span>', "alice@ajaia.test · You")
    if people:
        rows = owner_row + person("bob", role_select("bob", "Editor")) + person("carol", role_select("carol", "Viewer"))
        lst = f'<div style="display: flex; flex-direction: column;"><span class="section-label" style="color: var(--muted);">People with access</span>{rows}</div>'
    else:
        lst = (f'<div style="display: flex; flex-direction: column;"><span class="section-label" style="color: var(--muted);">People with access</span>{owner_row}'
               '<p class="meta" style="margin: var(--space-2) 0 0; color: var(--muted);">Only you have access.</p></div>')
    note = ('<p class="meta" style="margin: 0; color: var(--muted);">Viewers can read and see live changes. Editors can also edit the text. '
            'Only you can rename, share or delete.</p>')
    return add + lst + note


def editor(u, role, save="saved", live=None, people=None, owner=None, content=None, above="", tool=True, paper_style="", extra="",
           title="Welcome to Ajaia Docs", back="DocumentsMine.dc.html"):
    tbar = titlebar(title=title, role=role, save=save, live=live, people=people, owner=owner, back=back)
    return header(u) + tbar + (toolbar() if tool and role != "viewer" else "") + paper(content if content is not None else WELCOME.format(caret=""), paper_style, above=above) + extra


FRAMES = {}


def add(file, title, page_id, body, h=900, interactive=False):
    FRAMES[file] = dict(title=title, page=page_id, h=h, interactive=interactive)
    (OUT / file).write_text(page(title, body, h), encoding="utf-8")


# ---------- M2 - Documents ----------
P = "m2-documents"
add("EditorOwner.dc.html", "Editor", P, editor("alice", "owner"), interactive=True)
add("EditorNew.dc.html", "Editor - New document", P,
    editor("alice", "owner", title="Untitled document",
           content='<p style="margin: 0; color: var(--muted);">Start typing…</p>', paper_style=" min-height: 520px;").replace(
        'value="Untitled document" style="', 'value="Untitled document" style="background: var(--accent-soft) !important; ', 1), h=820)
states = "".join(
    f'<div style="display: flex; flex-direction: column; gap: var(--space-2);"><span class="section-label" style="color: var(--muted); padding: 0 var(--space-8);">{lab}</span>{titlebar(save=s)}</div>'
    for lab, s in (("Saving", "saving"), ("Save failed, retrying (2 s, 4 s, 8 s)", "failed"), ("Save failed after 3 tries", "failed-final")))
add("EditorSaveStates.dc.html", "Editor - Save states", P,
    header("alice") + f'<div style="display: flex; flex-direction: column; gap: var(--space-6); padding: var(--space-8) 0;">{states}</div>', h=520)
add("EditorConflict.dc.html", "Editor - Changed elsewhere", P,
    header("alice") + titlebar(save="conflict") + toolbar(disabled=True) +
    paper(WELCOME.format(caret=""), " opacity: .6;",
          above=banner("warning", "This document was changed somewhere else. Reload to get the latest version.",
                       '<button class="ad-btn ad-btn-secondary ad-btn-sm" type="button">Reload</button>')))
add("EditorNotFound.dc.html", "Editor - Not found", P,
    header("alice") + '<main style="flex: 1; display: flex; justify-content: center; padding: 96px var(--space-8);">' +
    empty("Document not found", "Document not found or you don't have access.",
          '<a class="ad-btn ad-btn-secondary" href="DocumentsMine.dc.html">Back to documents</a>', icon="lock") + "</main>", h=640)

# ---------- M3 - Documents list ----------
P = "m3-documents-list"
add("DocumentsMine.dc.html", "Documents", P, docs_page("alice", "mine", ALICE_ROWS), h=800, interactive=True)
add("DocumentsShared.dc.html", "Documents - Shared with me", P,
    docs_page("bob", "shared", [("Welcome to Ajaia Docs", "alice", "editor", "Edited 5 min ago", "EditorLiveBob.dc.html", False)], counts=(1, 1)),
    h=700, interactive=True)
add("DocumentsEmpty.dc.html", "Documents - Empty", P,
    docs_page("carol", "mine", counts=(0, 1), table='<div class="ad-table">' + empty(
        "No documents yet", "Create one or import a file.", BTN_IMPORT + BTN_NEW) + "</div>"), h=760)
add("DocumentsSharedEmpty.dc.html", "Documents - Shared with me empty", P,
    docs_page("alice", "shared", counts=(3, 0), table='<div class="ad-table">' + empty(
        "Nothing shared with you yet", "When someone shares a document with you, it shows up here.", icon="users") + "</div>"), h=700)
add("DocumentsNoMatch.dc.html", "Documents - No search match", P,
    docs_page("alice", "mine", search_value="budget", table='<div class="ad-table">' + empty(
        "No documents match “budget”", "Try a shorter word, or check the other tab.", icon="search") + "</div>"), h=700)
add("DocumentsLoading.dc.html", "Documents - Loading", P,
    docs_page("alice", "mine", table='<div class="ad-table" style="padding: var(--space-6);" aria-busy="true" aria-label="Loading documents">'
              '<div class="ad-col"><div class="ad-skel" style="width: 90%;"></div><div class="ad-skel" style="width: 72%;"></div>'
              '<div class="ad-skel" style="width: 80%;"></div><div class="ad-skel" style="width: 60%;"></div></div></div>'), h=640)
add("DocumentsError.dc.html", "Documents - Couldn't load", P,
    docs_page("alice", "mine", table=banner("danger", "Couldn't load documents.",
                                            '<button class="ad-btn ad-btn-secondary ad-btn-sm" type="button">Retry</button>').replace("max-width: var(--paper-width); ", "")), h=560)
add("DocumentsRowMenu.dc.html", "Documents - Row menu", P, docs_page("alice", "mine", ALICE_ROWS, menu_on="Q1 planning notes"), h=800)
add("DocumentsDelete.dc.html", "Documents - Delete confirm", P,
    docs_page("alice", "mine", ALICE_ROWS) + dialog(
        "Delete “Q1 planning notes”?",
        '<p style="margin: 0;">This can\'t be undone. People you shared it with lose access.</p>',
        '<button class="ad-btn ad-btn-ghost" type="button">Cancel</button><button class="ad-btn ad-btn-danger" type="button">Delete</button>', top=180)
    .replace('href="EditorOwner.dc.html" aria-label="Close"', 'href="DocumentsMine.dc.html" aria-label="Close"'), h=800)

# ---------- M4 - File import ----------
P = "m4-file-import"
add("ImportImporting.dc.html", "Import button - Importing", P,
    docs_page("alice", "mine", ALICE_ROWS, importing=True), h=800, interactive=True)
IMPORTED = """<h1>Onboarding plan</h1>
<p>Notes for the first two weeks. <b>Owner:</b> people team.</p>
<h2>Week one</h2>
<ol><li>Laptop and accounts on day one.</li><li>Meet the team and pick a buddy.</li><li>Read the <i>product overview</i>.</li></ol>
<h2>Week two</h2>
<ul><li>Ship a small first change.</li><li>Present what you learned.</li></ul>"""
add("ImportDone.dc.html", "Import button - Imported", P,
    editor("alice", "owner", title="sample", content=IMPORTED) + toast("success", "Imported sample.md"), h=880)
errs = [("Wrong type", "Only .txt, .md, .docx and .html files are supported."),
        ("Over 5 MB", "This file is larger than 5 MB."),
        ("No text", "This file has no text we can import."),
        ("Corrupt .docx", "We couldn't read this Word file. Try saving it again or export as .txt."),
        ("Too large after conversion (server 413)", "This file is too large to import (max ~350 KB of text after conversion).")]
err_list = "".join(
    f'<div style="display: flex; flex-direction: column; gap: var(--space-2);"><span class="section-label" style="color: var(--muted);">{lab}</span>'
    f'{toast("error", msg).replace("position: absolute; right: var(--space-6); bottom: var(--space-6);", "")}</div>' for lab, msg in errs)
add("ImportErrors.dc.html", "Import button - Errors", P,
    header("alice") + '<main style="padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-6);">'
    '<p class="body" style="margin: 0; color: var(--muted); max-width: 640px;">Each import error shows as a toast at the bottom right and stays until dismissed. Nothing is created.</p>'
    f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-6); max-width: 900px;">{err_list}</div></main>', h=600)

# ---------- M5 - Sharing ----------
P = "m5-sharing"
add("ShareDialog.dc.html", "Share dialog", P,
    editor("alice", "owner") + dialog("Share “Welcome to Ajaia Docs”", share_body(),
                                      '<a class="ad-btn ad-btn-secondary" href="EditorOwner.dc.html">Done</a>'), interactive=True)
add("ShareDialogError.dc.html", "Share dialog - Unknown email", P,
    editor("alice", "owner") + dialog("Share “Welcome to Ajaia Docs”",
                                      share_body(error="No user with that email. Try alice@, bob@ or carol@ajaia.test.", value="dan@ajaia.test"),
                                      '<a class="ad-btn ad-btn-secondary" href="EditorOwner.dc.html">Done</a>'))
add("ShareDialogEmpty.dc.html", "Share dialog - Only you", P,
    editor("alice", "owner", title="Q1 planning notes", content="<h1>Q1 planning notes</h1><p>Draft goals for the quarter.</p>") +
    dialog("Share “Q1 planning notes”", share_body(people=False), '<a class="ad-btn ad-btn-secondary" href="EditorOwner.dc.html">Done</a>'), h=820)
add("EditorAsEditor.dc.html", "Editor - Editor role", P,
    editor("bob", "editor", owner="alice", back="DocumentsShared.dc.html"))
add("EditorAsViewer.dc.html", "Editor - View only", P,
    editor("carol", "viewer", save=None, owner="alice", back="DocumentsShared.dc.html",
           above=banner("neutral", "View only — you'll see changes live.")))

# ---------- M6 - Live editing ----------
P = "m6-live-editing"
add("EditorLiveBob.dc.html", "Editor - Live", P,
    editor("bob", "editor", live="live", people=["bob", "alice", "carol"], owner="alice", back="DocumentsShared.dc.html",
           content=WELCOME.format(caret=caret("alice")).replace("Read the", "Read the" + caret("bob"), 1)), interactive=True)
add("EditorConnecting.dc.html", "Editor - Connecting", P,
    editor("bob", "editor", save=None, live="connecting", owner="alice", back="DocumentsShared.dc.html",
           content='<div class="ad-col" aria-busy="true" aria-label="Loading document"><div class="ad-skel" style="width: 50%; height: 28px;"></div>'
                   '<div class="ad-skel" style="width: 95%;"></div><div class="ad-skel" style="width: 88%;"></div><div class="ad-skel" style="width: 70%;"></div>'
                   '<div class="ad-skel" style="width: 40%; height: 22px; margin-top: var(--space-4);"></div><div class="ad-skel" style="width: 92%;"></div>'
                   '<div class="ad-skel" style="width: 64%;"></div></div>').replace('class="ad-toolbar"', 'class="ad-toolbar" aria-disabled="true"'), h=760)
add("EditorReconnecting.dc.html", "Editor - Reconnecting", P,
    editor("bob", "editor", live="reconnecting", people=["bob"], owner="alice", back="DocumentsShared.dc.html"))
add("EditorOffline.dc.html", "Editor - Offline", P,
    header("bob") + titlebar(role="editor", save=None, live="offline", owner="alice", back="DocumentsShared.dc.html") + toolbar(disabled=True) +
    paper(WELCOME.format(caret=""), " opacity: .6;",
          above=banner("danger", "You're offline. Changes can't be saved until you reconnect.")))
add("EditorAccessRemoved.dc.html", "Editor - Access removed", P,
    header("bob") + '<main style="flex: 1; display: flex; justify-content: center; padding: 96px var(--space-8);">' +
    empty("Access removed", "Your access to this document was removed.",
          '<a class="ad-btn ad-btn-secondary" href="DocumentsShared.dc.html">Back to documents</a>', icon="lock") + "</main>", h=640)

json.dump(FRAMES, open(OUT.parent / "frames.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(len(FRAMES), "frames")

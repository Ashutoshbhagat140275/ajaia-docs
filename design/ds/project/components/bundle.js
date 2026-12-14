/* @ds-bundle: {"format":4,"namespace":"AjaiaDocs","components":[{"name":"Button"},{"name":"IconButton"},{"name":"TextField"},{"name":"SelectField"},{"name":"Tabs"},{"name":"Avatar"},{"name":"RoleBadge"},{"name":"SaveStatus"},{"name":"LiveStatus"},{"name":"PresenceBar"},{"name":"AppHeader"},{"name":"DocumentRow"},{"name":"DocumentTable"},{"name":"RowMenu"},{"name":"EditorToolbar"},{"name":"Dialog"},{"name":"Toast"},{"name":"Banner"},{"name":"EmptyState"},{"name":"Skeleton"},{"name":"Icon"}]} */
(function () {
  var R = window.React, h = R.createElement;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(" "); }

  var PATHS = {
    doc: "M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6",
    search: "M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14z M16.5 16.5L21 21",
    plus: "M12 5v14 M5 12h14",
    upload: "M12 16V4 M7 9l5-5l5 5 M5 20h14",
    more: "M5 12h.01 M12 12h.01 M19 12h.01",
    close: "M6 6l12 12 M18 6L6 18",
    check: "M5 12l5 5l9-10",
    alert: "M12 8v5 M12 16h.01 M12 3l9 17H3z",
    back: "M15 6l-6 6l6 6",
    undo: "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3",
    redo: "M15 14l5-5l-5-5 M20 9H10a6 6 0 0 0 0 12h3",
    ul: "M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01",
    ol: "M10 6h10 M10 12h10 M10 18h10 M4 5l1-1v4 M4 14h2l-2 3h2",
    codeblock: "M8 8l-4 4l4 4 M16 8l4 4l-4 4",
    link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1 M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
    left: "M4 6h16 M4 10h10 M4 14h16 M4 18h10",
    center: "M4 6h16 M7 10h10 M4 14h16 M7 18h10",
    right: "M4 6h16 M10 10h10 M4 14h16 M10 18h10",
    share: "M16 8a3 3 0 1 0 0-.01 M8 12a3 3 0 1 0 0-.01 M16 16a3 3 0 1 0 0-.01 M10.6 10.7l2.8-1.4 M10.6 13.3l2.8 1.4",
    trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13",
    users: "M9 11a4 4 0 1 0 0-.01 M2 20a7 7 0 0 1 14 0 M16 4a4 4 0 0 1 0 8 M22 20a7 7 0 0 0-4-6.3"
  };
  function Icon(p) {
    return h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: p.className },
      h("path", { d: PATHS[p.name] || "" }));
  }

  function Button(p) {
    var v = p.variant || "secondary";
    var rest = Object.assign({}, p); delete rest.variant; delete rest.size; delete rest.icon; delete rest.children;
    return h("button", Object.assign({ type: "button" }, rest, { className: cx("ad-btn", "ad-btn-" + v, p.size === "sm" && "ad-btn-sm", p.className) }),
      p.icon ? h(Icon, { name: p.icon }) : null, p.children);
  }
  function IconButton(p) {
    return h("button", { type: "button", className: "ad-iconbtn", "aria-label": p.label, title: p.label, onClick: p.onClick }, h(Icon, { name: p.icon }));
  }

  function TextField(p) {
    var id = p.id || "f-" + (p.label || "x").toLowerCase().replace(/[^a-z]+/g, "-");
    var input = h("input", { id: id, className: cx("ad-input", p.search && "ad-input-search"), type: p.type || "text", placeholder: p.placeholder, defaultValue: p.value, "aria-invalid": p.error ? "true" : undefined, "aria-describedby": p.error || p.hint ? id + "-msg" : undefined, list: p.list });
    return h("div", { className: "ad-field", style: p.style },
      p.label ? h("label", { className: p.hideLabel ? "ad-sr" : "ad-label", htmlFor: id }, p.label) : null,
      p.search ? h("div", { className: "ad-search" }, h(Icon, { name: "search" }), input) : input,
      p.error ? h("span", { id: id + "-msg", className: "ad-error" }, p.error) : p.hint ? h("span", { id: id + "-msg", className: "ad-hint" }, p.hint) : null);
  }
  function SelectField(p) {
    var id = p.id || "s-" + (p.label || "x").toLowerCase().replace(/[^a-z]+/g, "-");
    return h("div", { className: "ad-field", style: p.style },
      p.label ? h("label", { className: p.hideLabel ? "ad-sr" : "ad-label", htmlFor: id }, p.label) : null,
      h("select", { id: id, className: "ad-select", defaultValue: p.value },
        (p.options || []).map(function (o) { return h("option", { key: o, value: o }, o); })));
  }

  function Tabs(p) {
    return h("div", { className: "ad-tabs", role: "tablist", "aria-label": p.label || "Tabs" },
      p.tabs.map(function (t) {
        return h("button", { key: t.id, className: "ad-tab", role: "tab", "aria-selected": t.id === p.active ? "true" : "false" },
          t.label, t.count != null ? h("span", { className: "ad-count" }, t.count) : null);
      }));
  }

  function initials(name) { return (name || "?").split(" ").map(function (s) { return s[0]; }).join("").slice(0, 2).toUpperCase(); }
  function Avatar(p) {
    return h("span", { className: cx("ad-av", "ad-av-" + p.color, p.size === "md" && "ad-av-md"), title: p.title || p.name, "aria-label": p.name, role: "img" }, initials(p.name));
  }

  var ROLE = { owner: "Owner", editor: "Editor", viewer: "View only" };
  function RoleBadge(p) { return h("span", { className: "ad-badge ad-badge-" + p.role }, ROLE[p.role]); }

  function SaveStatus(p) {
    var s = p.state || "saved";
    if (s === "saving") return h("span", { className: "ad-status", role: "status" }, h("span", { className: "ad-spin", "aria-hidden": true }), "Saving…");
    if (s === "failed") return h("span", { className: "ad-status ad-status-failed", role: "status" }, "Save failed – retrying");
    if (s === "failed-final") return h("span", { className: "ad-status ad-status-failed", role: "status" }, "Save failed – ", h("button", { className: "ad-linkbtn", type: "button" }, "Retry"));
    if (s === "conflict") return h("span", { className: "ad-status ad-status-failed", role: "status" }, "Changed elsewhere – ", h("button", { className: "ad-linkbtn", type: "button" }, "Reload"));
    return h("span", { className: "ad-status", role: "status" }, h(Icon, { name: "check", className: "ad-ico-s" }), "Saved");
  }

  var LIVE = { live: "Live", reconnecting: "Reconnecting…", offline: "Offline", connecting: "Connecting…" };
  function LiveStatus(p) {
    var s = p.state || "live";
    return h("span", { className: "ad-status ad-status-" + (s === "connecting" ? "offline" : s), role: "status" }, h("span", { className: "ad-dot", "aria-hidden": true }), LIVE[s]);
  }

  function PresenceBar(p) {
    var people = p.people || [], shown = people.slice(0, 4), extra = people.length - shown.length;
    return h("span", { className: "ad-presence", "aria-label": people.length + " people in this document" },
      shown.map(function (x) { return h(Avatar, { key: x.name, name: x.name, color: x.color, title: x.name + (x.you ? " (You)" : "") + " · " + ROLE[x.role] }); }),
      extra > 0 ? h("span", { className: "ad-av ad-more" }, "+" + extra) : null);
  }

  function AppHeader(p) {
    var u = p.user || { name: "Alice Rao", color: "alice" };
    return h("header", { className: "ad-header" },
      h("a", { className: "ad-brand", href: "#" }, "Ajaia Docs"),
      h("div", { className: "ad-me" }, h(Avatar, { name: u.name, color: u.color, size: "md" }), u.name,
        h(Button, { variant: "ghost", size: "sm" }, "Switch user")));
  }

  function RowMenu(p) {
    return h("div", { className: "ad-menu", role: "menu" },
      h("button", { role: "menuitem", type: "button" }, h(Icon, { name: "doc" }), "Open"),
      h("button", { role: "menuitem", type: "button", className: "ad-danger" }, h(Icon, { name: "trash" }), "Delete"));
  }
  function DocumentRow(p) {
    return h("div", { className: "ad-row", role: "row", tabIndex: 0 },
      h("div", { className: "ad-row-title", role: "cell" }, h(Icon, { name: "doc" }), h("span", null, p.title)),
      h("div", { className: "ad-owner", role: "cell" }, h(Avatar, { name: p.owner.name, color: p.owner.color }), h("span", null, p.owner.you ? "You" : p.owner.name)),
      h("div", { role: "cell" }, h(RoleBadge, { role: p.role })),
      h("div", { className: "ad-time", role: "cell", title: p.exact }, p.edited),
      h("div", { role: "cell" }, p.role === "owner" ? h(IconButton, { icon: "more", label: "More actions for " + p.title }) : null));
  }
  function DocumentTable(p) {
    return h("div", { className: "ad-table", role: "table", "aria-label": p.label || "Documents" },
      h("div", { className: "ad-thead", role: "row" }, h("span", null, "Title"), h("span", null, "Owner"), h("span", null, "Your role"), h("span", null, "Last edited"), h("span", { className: "ad-sr" }, "Actions")),
      (p.rows || []).map(function (r) { return h(DocumentRow, Object.assign({ key: r.title }, r)); }));
  }

  function TB(p) {
    return h("button", { type: "button", className: "ad-tbtn", "aria-label": p.label, title: p.label + (p.keys ? " (" + p.keys + ")" : ""), "aria-pressed": p.on ? "true" : "false", disabled: p.disabled }, p.icon ? h(Icon, { name: p.icon }) : p.text);
  }
  function EditorToolbar(p) {
    var a = p.active || [], on = function (k) { return a.indexOf(k) >= 0; }, sep = function (k) { return h("span", { className: "ad-tsep", key: k, "aria-hidden": true }); };
    return h("div", { className: "ad-toolbar", role: "toolbar", "aria-label": "Formatting" },
      h(TB, { icon: "undo", label: "Undo", keys: "Ctrl+Z" }), h(TB, { icon: "redo", label: "Redo", keys: "Ctrl+Y", disabled: p.noRedo }), sep(1),
      h("label", { className: "ad-sr", htmlFor: "tb-style" }, "Text style"),
      h("select", { id: "tb-style", className: "ad-tselect", defaultValue: p.style || "Normal text" }, ["Normal text", "Heading 1", "Heading 2", "Heading 3"].map(function (o) { return h("option", { key: o }, o); })), sep(2),
      h(TB, { text: h("b", null, "B"), label: "Bold", keys: "Ctrl+B", on: on("bold") }),
      h(TB, { text: h("i", { style: { fontFamily: "Georgia, serif" } }, "I"), label: "Italic", keys: "Ctrl+I", on: on("italic") }),
      h(TB, { text: h("u", null, "U"), label: "Underline", keys: "Ctrl+U", on: on("underline") }),
      h(TB, { text: h("s", null, "S"), label: "Strikethrough", on: on("strike") }),
      h(TB, { text: h("span", { style: { fontFamily: "ui-monospace, Consolas, monospace", fontSize: "13px" } }, "</>"), label: "Inline code", on: on("code") }), sep(3),
      h(TB, { icon: "ul", label: "Bulleted list", on: on("bullet") }), h(TB, { icon: "ol", label: "Numbered list", on: on("ordered") }), h(TB, { icon: "codeblock", label: "Code block", on: on("codeblock") }), sep(4),
      h(TB, { icon: "link", label: "Link", on: on("link") }), sep(5),
      h(TB, { icon: "left", label: "Align left", on: on("left") || (!on("center") && !on("right")) }), h(TB, { icon: "center", label: "Align center", on: on("center") }), h(TB, { icon: "right", label: "Align right", on: on("right") }));
  }

  function Dialog(p) {
    return h("div", { className: "ad-scrim" },
      h("div", { className: "ad-dialog", role: "dialog", "aria-modal": "true", "aria-labelledby": "dlg-t" },
        h("div", { className: "ad-dialog-head" }, h("h2", { id: "dlg-t" }, p.title), h(IconButton, { icon: "close", label: "Close" })),
        h("div", { className: "ad-dialog-body" }, p.children),
        p.footer ? h("div", { className: "ad-dialog-foot" }, p.footer) : null));
  }

  function Toast(p) {
    var tone = p.tone || "success";
    return h("div", { className: "ad-toast ad-toast-" + tone, role: tone === "error" ? "alert" : "status" },
      h("span", { className: "ad-toast-icon" }, h(Icon, { name: tone === "error" ? "alert" : "check" })),
      h("p", null, p.message),
      tone === "error" ? h(IconButton, { icon: "close", label: "Dismiss" }) : null);
  }

  function Banner(p) {
    return h("div", { className: "ad-banner ad-banner-" + (p.tone || "warning"), role: "alert" }, h("span", null, p.message), p.action || null);
  }

  function EmptyState(p) {
    return h("div", { className: "ad-empty" }, h(Icon, { name: p.icon || "doc", className: "ad-empty-icon" }),
      h("h3", null, p.title), p.text ? h("p", null, p.text) : null, p.actions ? h("div", { className: "ad-actions" }, p.actions) : null);
  }

  function Skeleton(p) {
    var n = p.rows || 3, out = [];
    for (var i = 0; i < n; i++) out.push(h("div", { key: i, className: "ad-skel", style: { width: (90 - i * 17) + "%" } }));
    return h("div", { className: "ad-col", "aria-busy": "true", "aria-label": "Loading" }, out);
  }

  window.AjaiaDocs = Object.assign(window.AjaiaDocs || {}, {
    Button: Button, IconButton: IconButton, TextField: TextField, SelectField: SelectField, Tabs: Tabs, Avatar: Avatar,
    RoleBadge: RoleBadge, SaveStatus: SaveStatus, LiveStatus: LiveStatus, PresenceBar: PresenceBar, AppHeader: AppHeader,
    DocumentRow: DocumentRow, DocumentTable: DocumentTable, RowMenu: RowMenu, EditorToolbar: EditorToolbar, Dialog: Dialog,
    Toast: Toast, Banner: Banner, EmptyState: EmptyState, Skeleton: Skeleton, Icon: Icon
  });
})();

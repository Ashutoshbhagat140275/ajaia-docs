// Writes components/<Comp>/preview.html + README.md for the Ajaia Docs design system.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2]; // .../design/ds/project/components
const A = "var A = window.AjaiaDocs, h = React.createElement;";
const C = [
  ["Button", "Actions", 72, `h("div",{className:"ad-stage"}, h(A.Button,{variant:"primary",icon:"plus"},"New document"), h(A.Button,{icon:"upload"},"Import file"), h(A.Button,{variant:"ghost"},"Cancel"), h(A.Button,{variant:"danger"},"Delete"), h(A.Button,{variant:"primary",disabled:true},"Add"))`,
   `Buttons for actions. **Primary** (ink fill, white text) at most once per view, for the thing the page is for: "New document", "Add", "Delete" in a confirm dialog uses **danger**. **Secondary** (hairline border) for everything else, e.g. "Import file". **Ghost** for low-weight actions in bars ("Switch user", "Cancel"). Never amber: the accent is for active states only.\n\nLabels are verbs in sentence case. Height \`control-md\` (36px); \`size="sm"\` is \`control-sm\` (32px).`],
  ["IconButton", "Actions", 64, `h("div",{className:"ad-stage"}, h(A.IconButton,{icon:"more",label:"More actions"}), h(A.IconButton,{icon:"close",label:"Close"}), h(A.IconButton,{icon:"back",label:"Back to documents"}))`,
   `A square icon-only button (32px). Always pass \`label\`: it becomes the aria-label and tooltip. Used for the row ⋯ menu, dialog close, editor back arrow.`],
  ["TextField", "Forms", 200, `h("div",{className:"ad-stage",style:{alignItems:"flex-start"}}, h(A.TextField,{label:"Email",placeholder:"name@ajaia.test",style:{width:"240px"}}), h(A.TextField,{label:"Email",value:"dan@ajaia.test",error:"No user with that email. Try alice@, bob@ or carol@ajaia.test.",style:{width:"300px"}}), h(A.TextField,{label:"Search by title",hideLabel:true,search:true,placeholder:"Search by title",style:{width:"260px"}}))`,
   `Label above, input, then one line of hint (muted) or error (danger). The error also turns the border \`danger\`. Search fields hide the label visually (still read by screen readers) and show a search icon. Inputs are 36px, border \`line-strong\`.`],
  ["SelectField", "Forms", 104, `h("div",{className:"ad-stage"}, h(A.SelectField,{label:"Role",options:["Editor","Viewer"],value:"Editor",style:{width:"160px"}}))`,
   `Native select with the field label. Used for the share role (Editor / Viewer, default Editor).`],
  ["Tabs", "Navigation", 72, `h("div",{style:{padding:"16px"}}, h(A.Tabs,{label:"Documents",active:"shared",tabs:[{id:"mine",label:"My documents",count:3},{id:"shared",label:"Shared with me",count:1}]}))`,
   `Tabs under the page header. The active tab gets ink text and the house 2px amber strip underneath; others are muted. Counts are optional and muted.`],
  ["Avatar", "People", 64, `h("div",{className:"ad-stage"}, h(A.Avatar,{name:"Alice Rao",color:"alice"}), h(A.Avatar,{name:"Bob Mehta",color:"bob"}), h(A.Avatar,{name:"Carol Diaz",color:"carol"}), h(A.Avatar,{name:"Alice Rao",color:"alice",size:"md"}))`,
   `Initials in a circle, colored per seeded user (\`user-alice\`, \`user-bob\`, \`user-carol\`). The same color is that person's live cursor. 24px in rows, 32px (\`size="md"\`) in the header and share dialog.`],
  ["RoleBadge", "Status", 64, `h("div",{className:"ad-stage"}, h(A.RoleBadge,{role:"owner"}), h(A.RoleBadge,{role:"editor"}), h(A.RoleBadge,{role:"viewer"}))`,
   `Your role on a document, the same everywhere (list rows, editor top bar). **Owner** = ink fill, **Editor** = \`accent-soft\` + \`accent-ink\`, **View only** = outlined. They differ in lightness, not only hue.`],
  ["SaveStatus", "Status", 96, `h("div",{className:"ad-stage"}, h(A.SaveStatus,{state:"saved"}), h(A.SaveStatus,{state:"saving"}), h(A.SaveStatus,{state:"failed"}), h(A.SaveStatus,{state:"failed-final"}), h(A.SaveStatus,{state:"conflict"}))`,
   `Autosave state in the editor top bar (spec 04 M2): Saved · Saving… · Save failed – retrying · Save failed – Retry · Changed elsewhere – Reload. Quiet (\`muted\`) when fine, \`danger\` when something needs the user. Announced politely (role=status).`],
  ["LiveStatus", "Status", 64, `h("div",{className:"ad-stage"}, h(A.LiveStatus,{state:"live"}), h(A.LiveStatus,{state:"reconnecting"}), h(A.LiveStatus,{state:"offline"}), h(A.LiveStatus,{state:"connecting"}))`,
   `Live connection state (spec 04 M6): ● Live (\`success\`), Reconnecting… (\`warning\`), Offline and Connecting… (\`muted\`). Sits next to the presence bar.`],
  ["PresenceBar", "People", 64, `h("div",{className:"ad-stage"}, h(A.PresenceBar,{people:[{name:"Alice Rao",color:"alice",role:"owner",you:true},{name:"Bob Mehta",color:"bob",role:"editor"},{name:"Carol Diaz",color:"carol",role:"viewer"}]}))`,
   `Stacked avatars of people who have the document open, yourself first. Hover shows name and role. More than 4 shows "+N".`],
  ["AppHeader", "Navigation", 88, `h(A.AppHeader,{user:{name:"Alice Rao",color:"alice"}})`,
   `The 56px top bar on every signed-in screen: the "Ajaia Docs" wordmark (serif, amber dot; a placeholder until there is a logo) links home; current user avatar, name and "Switch user" on the right.`],
  ["DocumentRow", "Documents", 80, `h("div",{className:"ad-table",style:{margin:"12px"}}, h(A.DocumentRow,{title:"Welcome to Ajaia Docs",owner:{name:"Alice Rao",color:"alice"},role:"editor",edited:"Edited 5 min ago",exact:"14 Dec 2026, 10:42"}))`,
   `One document in the list: icon + title (ink), owner avatar + name, role badge, relative edited time (exact time on hover), and a ⋯ menu button only for owners. The whole row opens the document.`],
  ["DocumentTable", "Documents", 260, `h("div",{style:{padding:"12px"}}, h(A.DocumentTable,{rows:[{title:"Welcome to Ajaia Docs",owner:{name:"Alice Rao",color:"alice",you:true},role:"owner",edited:"Edited 5 min ago"},{title:"Q1 planning notes",owner:{name:"Alice Rao",color:"alice",you:true},role:"owner",edited:"Edited yesterday"},{title:"Interview loop checklist",owner:{name:"Alice Rao",color:"alice",you:true},role:"owner",edited:"Edited 12 Dec"}]}))`,
   `The documents list: a hairline card with a small all-caps column header (the house section-label style) and DocumentRows. Columns: Title · Owner · Your role · Last edited · actions. Newest first.`],
  ["RowMenu", "Documents", 120, `h("div",{className:"ad-stage"}, h(A.RowMenu,null))`,
   `The ⋯ menu on an owner's row: Open, Delete (danger text). Delete always opens a confirm dialog.`],
  ["EditorToolbar", "Editor", 80, `h("div",{style:{padding:"12px"}}, h(A.EditorToolbar,{active:["bold","bullet"],style:"Heading 2"}))`,
   `The formatting bar above the editor paper (spec 04 M2): Undo, Redo | style dropdown (Normal text, Heading 1-3) | Bold, Italic, Underline, Strikethrough, Inline code | Bulleted list, Numbered list, Code block | Link | Align left, center, right. Active formats show \`surface-muted\` plus a thin amber underline. Every button has a label and keyboard shortcut in its tooltip. Hidden for viewers.`],
  ["Dialog", "Overlays", 300, `h(A.Dialog,{title:"Delete \\u201cQ1 planning notes\\u201d?",footer:h(React.Fragment,null,h(A.Button,{variant:"ghost"},"Cancel"),h(A.Button,{variant:"danger"},"Delete"))}, h("p",{style:{margin:0}},"This can\\u2019t be undone. People you shared it with lose access."))`,
   `Modal on a \`scrim\` with \`shadow-dialog\`. Serif title, body, optional footer with actions right-aligned (primary or danger last). Closes on Esc and the × button; focus is trapped inside.`],
  ["Toast", "Feedback", 150, `h("div",{className:"ad-col",style:{padding:"16px"}}, h(A.Toast,{tone:"success",message:"Shared with Bob Mehta as Editor"}), h(A.Toast,{tone:"error",message:"Only .txt, .md, .docx and .html files are supported."}))`,
   `Small message bottom-right. Success disappears after 4 s; errors stay until dismissed and use \`danger-soft\`/\`danger-ink\`. One sentence, no exclamation marks.`],
  ["Banner", "Feedback", 130, `h("div",{className:"ad-col",style:{padding:"16px"}}, h(A.Banner,{tone:"warning",message:"This document was changed somewhere else. Reload to get the latest version.",action:h(A.Button,{size:"sm"},"Reload")}), h(A.Banner,{tone:"neutral",message:"View only \\u2014 you\\u2019ll see changes live."}))`,
   `Full-width message above the editor paper. **warning** for the 409 conflict (editing pauses), **neutral** for the viewer note, **danger** for "You're offline" style blockers.`],
  ["EmptyState", "Feedback", 280, `h(A.EmptyState,{title:"No documents yet",text:"Create one or import a file.",actions:h(React.Fragment,null,h(A.Button,{variant:"primary",icon:"plus"},"New document"),h(A.Button,{icon:"upload"},"Import file"))})`,
   `Centered icon, serif heading, one muted line, and the actions that fix the emptiness. Used for empty tabs, no search matches and the 404 page.`],
  ["Skeleton", "Feedback", 110, `h("div",{style:{padding:"16px",background:"var(--surface)"}}, h(A.Skeleton,{rows:3}))`,
   `Grey pulsing bars while a list or document loads, never a blank screen. Motion stops under reduced-motion.`],
  ["Icon", "Foundations", 64, `h("div",{className:"ad-stage",style:{color:"var(--body)"}}, ["doc","search","plus","upload","more","close","check","alert","back","undo","redo","ul","ol","codeblock","link","left","center","right","share","trash","users"].map(function(n){return h("span",{key:n,title:n,style:{width:"20px",height:"20px",display:"inline-block"}},h(A.Icon,{name:n}))}))`,
   `A small 24px stroke icon set (1.75 stroke, round caps) drawn with currentColor. In the app use lucide-react icons with the same stroke (FileText, Search, Plus, Upload, MoreHorizontal, X, Check, AlertTriangle, ChevronLeft, Undo2, Redo2, List, ListOrdered, Code, Link, AlignLeft, AlignCenter, AlignRight, Share2, Trash2, Users).`]
];

for (const [name, group, height, render, readme] of C) {
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "preview.html"),
`<!-- @dsCard group="${group}" height=${height} -->
<!doctype html>
<html>
<head><meta charset="utf-8"><title>${name} — preview</title></head>
<body>
<div id="root"></div>
<script>
  ${A}
  ReactDOM.createRoot(document.getElementById("root")).render(${render});
</script>
</body>
</html>
`);
  writeFileSync(join(dir, "README.md"), `# ${name}\n\n${readme}\n`);
}
console.log("wrote", C.length, "components");

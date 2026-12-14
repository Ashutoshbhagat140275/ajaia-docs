# Screen pictures

One PNG per approved frame, made from the canvas with `render_screens.py` (laptop width 1280).
Canvas: https://claude.ai/artifact/3DiXQiQhyVkNdun44gzYsr · Design System: https://claude.ai/artifact/FV33kMfuTcYrgFYWNUJcKa

| Module | Frame | Picture | Canvas |
|---|---|---|---|
| M1 | User switcher | `m1-users-session/user-switcher.png` | #artboard-Login |
| M1 | User switcher - Can't reach the server | `m1-users-session/user-switcher-can-t-reach-the-server.png` | #artboard-LoginError |
| M2 | Editor | `m2-documents/editor.png` | #artboard-EditorOwner |
| M2 | Editor - New document | `m2-documents/editor-new-document.png` | #artboard-EditorNew |
| M2 | Editor - Save states | `m2-documents/editor-save-states.png` | #artboard-EditorSaveStates |
| M2 | Editor - Changed elsewhere | `m2-documents/editor-changed-elsewhere.png` | #artboard-EditorConflict |
| M2 | Editor - Not found | `m2-documents/editor-not-found.png` | #artboard-EditorNotFound |
| M3 | Documents | `m3-documents-list/documents.png` | #artboard-DocumentsMine |
| M3 | Documents - Shared with me | `m3-documents-list/documents-shared-with-me.png` | #artboard-DocumentsShared |
| M3 | Documents - Empty | `m3-documents-list/documents-empty.png` | #artboard-DocumentsEmpty |
| M3 | Documents - Shared with me empty | `m3-documents-list/documents-shared-with-me-empty.png` | #artboard-DocumentsSharedEmpty |
| M3 | Documents - No search match | `m3-documents-list/documents-no-search-match.png` | #artboard-DocumentsNoMatch |
| M3 | Documents - Loading | `m3-documents-list/documents-loading.png` | #artboard-DocumentsLoading |
| M3 | Documents - Couldn't load | `m3-documents-list/documents-couldn-t-load.png` | #artboard-DocumentsError |
| M3 | Documents - Row menu | `m3-documents-list/documents-row-menu.png` | #artboard-DocumentsRowMenu |
| M3 | Documents - Delete confirm | `m3-documents-list/documents-delete-confirm.png` | #artboard-DocumentsDelete |
| M4 | Import button - Importing | `m4-file-import/import-button-importing.png` | #artboard-ImportImporting |
| M4 | Import button - Imported | `m4-file-import/import-button-imported.png` | #artboard-ImportDone |
| M4 | Import button - Errors | `m4-file-import/import-button-errors.png` | #artboard-ImportErrors |
| M5 | Share dialog | `m5-sharing/share-dialog.png` | #artboard-ShareDialog |
| M5 | Share dialog - Unknown email | `m5-sharing/share-dialog-unknown-email.png` | #artboard-ShareDialogError |
| M5 | Share dialog - Only you | `m5-sharing/share-dialog-only-you.png` | #artboard-ShareDialogEmpty |
| M5 | Editor - Editor role | `m5-sharing/editor-editor-role.png` | #artboard-EditorAsEditor |
| M5 | Editor - View only | `m5-sharing/editor-view-only.png` | #artboard-EditorAsViewer |
| M6 | Editor - Live | `m6-live-editing/editor-live.png` | #artboard-EditorLiveBob |
| M6 | Editor - Connecting | `m6-live-editing/editor-connecting.png` | #artboard-EditorConnecting |
| M6 | Editor - Reconnecting | `m6-live-editing/editor-reconnecting.png` | #artboard-EditorReconnecting |
| M6 | Editor - Offline | `m6-live-editing/editor-offline.png` | #artboard-EditorOffline |
| M6 | Editor - Access removed | `m6-live-editing/editor-access-removed.png` | #artboard-EditorAccessRemoved |

To re-make them after a design change:

```
python "C:\Users\ashutosh\.claude\skills\ui-design\scripts\render_screens.py" design <scratch folder> --skip-page layout-options
```

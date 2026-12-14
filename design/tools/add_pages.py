"""Add generated frames of the given pages to canvas.json. Usage: python add_pages.py <project dir> <page id> [...]"""
import json, sys, pathlib

proj = pathlib.Path(sys.argv[1])
pages = sys.argv[2:]
NAMES = {"m2-documents": "M2 - Documents", "m3-documents-list": "M3 - Documents list", "m4-file-import": "M4 - File import",
         "m5-sharing": "M5 - Sharing", "m6-live-editing": "M6 - Live editing"}
frames = json.loads((proj.parent / "frames.json").read_text(encoding="utf-8"))
idx = json.loads((proj / "canvas.json").read_text(encoding="utf-8"))
for pid in pages:
    if not any(p["id"] == pid for p in idx["pages"]):
        idx["pages"].append({"id": pid, "name": NAMES[pid]})
    x = 0
    for f, m in frames.items():
        if m["page"] != pid:
            continue
        e = {"x": x, "y": 0, "w": 1280, "h": m["h"], "title": m["title"], "page": pid, "expand": "fill"}
        if m["interactive"]:
            e["is_interactive"] = True
        idx["boards"][f] = e
        if f not in idx["order"]:
            idx["order"].append(f)
        x += 1360
    idx["notes"]["t-" + pid] = {"x": 0, "y": -300, "text": NAMES[pid], "kind": "title1", "maxW": max(x - 80, 1280), "page": pid}
    idx["launch"] = {"view": "canvas", "page": pid}
(proj / "canvas.json").write_text(json.dumps(idx, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print("pages:", [p["id"] for p in idx["pages"]], "boards:", len(idx["boards"]))

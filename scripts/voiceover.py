"""Adds a spoken voice-over to video/walkthrough.mp4 with Sarvam AI text-to-speech (bulbul:v3).

Usage:  python scripts/voiceover.py [key file] [speaker]
- The API key is read from a file (default: ~/sarvam.key) and never printed or written anywhere else.
- One clip per chapter. If a clip is longer than its chapter, that chapter's last frame is held
  until the voice finishes, so nothing is sped up or cut. Output: video/walkthrough-voice.mp4
"""
import base64, json, os, pathlib, subprocess, sys, tempfile, urllib.error, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "video" / "walkthrough.mp4"
OUT = ROOT / "video" / "walkthrough-voice.mp4"
KEY_FILE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path.home() / "sarvam.key"
SPEAKER = sys.argv[2] if len(sys.argv) > 2 else None

# (start second in the silent video, narration). Starts match the chapters in video/index.html.
SEGMENTS = [
    (0, "This is Ajaia Docs, a small collaborative document editor, running live on AWS. There are three demo users and no passwords, so you can test sharing in seconds. Each browser tab can be a different user."),
    (22, "This is Alice's home screen: her documents, the ones shared with her, search, import, and new document."),
    (30, "I create a document and rename it. It saves on its own. The editor supports headings, bold, italic, lists, links, and alignment, all built from a small design system."),
    (48, "Sharing is owner only. Alice adds Bob as an Editor and Carol as a Viewer. These rules are enforced on the server, not just hidden on the screen. Without access you get a not found, so you can't even tell a document exists."),
    (66, "Now Bob opens the same document from another browser. His avatar joins, his named cursor appears, and his text shows up live. That's Yjs over an API Gateway WebSocket, with Lambda and DynamoDB behind it."),
    (90, "Import: a Markdown file becomes a new document, with headings and lists kept. Files are converted in the browser, cleaned, and checked again on the server, so scripts and unsafe links can't be stored."),
    (112, "Switching to Bob, the plan is under Shared with me. As an Editor he can write, but he can't rename, share, or delete."),
    (120, "Carol is a Viewer. No toolbar, read only, but she still sees changes live."),
    (128, "The owner can delete a document, and everyone it was shared with loses access."),
    (142, "Key decisions: access is enforced on the server, content is stored as checked JSON instead of HTML, and version checks mean no one's work is overwritten silently."),
    (152, "I cut real login, attachments, comments, version history, and a phone layout on purpose, to go deeper on editing, sharing, and live sync."),
    (163, "I built this with Claude Code, moving from requirements, to a spec, to a design, to code and tests. Running the browser tests against AWS found lost keystrokes caused by the account's Lambda limit, so I added batching and a self healing resync."),
    (184, "The stack is React and TipTap on Amplify, Express on Lambda, a WebSocket API with Yjs, and DynamoDB, with forty automated tests and browser tests against the live site. Thanks for watching."),
]
GAP = 0.6  # seconds of breathing room after each clip


def run(*args):
    subprocess.run(args, check=True, capture_output=True)


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         check=True, capture_output=True, text=True)
    return float(out.stdout.strip())


def tts(key, text):
    body = {"text": text, "target_language_code": "en-IN", "model": "bulbul:v3"}
    if SPEAKER:
        body["speaker"] = SPEAKER
    req = urllib.request.Request("https://api.sarvam.ai/text-to-speech", data=json.dumps(body).encode(), method="POST",
                                 headers={"api-subscription-key": key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return base64.b64decode(json.loads(r.read())["audios"][0])
    except urllib.error.HTTPError as e:
        sys.exit(f"Sarvam API error {e.code}: {e.read().decode(errors='replace')[:400]}")


def main():
    key = KEY_FILE.read_text(encoding="utf-8").strip()
    total = duration(SRC)
    work = pathlib.Path(tempfile.mkdtemp(prefix="voiceover-"))
    parts = []
    for i, (start, text) in enumerate(SEGMENTS):
        end = SEGMENTS[i + 1][0] if i + 1 < len(SEGMENTS) else total
        clip = work / f"v{i:02d}.wav"
        clip.write_bytes(tts(key, text))
        speech = duration(clip)
        slot = end - start
        hold = max(0.0, speech + GAP - slot)
        seg_len = slot + hold
        print(f"chapter {i:2d} @ {start:>3}s  slot {slot:5.1f}s  speech {speech:5.1f}s  hold +{hold:4.1f}s")
        part = work / f"p{i:02d}.mp4"
        run("ffmpeg", "-y", "-i", str(SRC), "-i", str(clip),
            "-filter_complex",
            f"[0:v]trim=start={start}:end={end},setpts=PTS-STARTPTS,fps=25,tpad=stop_mode=clone:stop_duration={hold:.3f}[v];"
            f"[1:a]aresample=48000,apad,atrim=0:{seg_len:.3f},asetpts=PTS-STARTPTS[a]",
            "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-preset", "medium",
            "-c:a", "aac", "-b:a", "128k", "-ac", "1", "-t", f"{seg_len:.3f}", str(part))
        parts.append(part)
    listing = work / "list.txt"
    listing.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
    joined = work / "joined.mp4"
    run("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(joined))
    # Even out loudness for laptop speakers.
    run("ffmpeg", "-y", "-i", str(joined), "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "128k",
        "-movflags", "+faststart", str(OUT))
    print(f"done: {OUT}  ({duration(OUT):.0f}s)")


if __name__ == "__main__":
    main()

import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Upload } from "lucide-react";
import { api, ApiRequestError } from "../lib/api";
import { ACCEPTED, ImportError } from "../import/errors";
import { Button } from "./ui";
import { useToast } from "./Toasts";

/** "Import file": converts in the browser, the server re-checks (spec/04 M4 - File import). */
export function ImportButton() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      // Loaded on demand: the Word/Markdown converters are large and only needed when importing.
      const { convertFile } = await import("../import/convert");
      const { title, content, sourceType } = await convertFile(file);
      const doc = await api.importDoc(title, content, sourceType);
      toast("success", `Imported ${file.name}`);
      navigate(`/d/${doc.docId}`);
    } catch (e) {
      toast("error", e instanceof ImportError || e instanceof ApiRequestError ? e.message : "We couldn't import this file.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input ref={input} type="file" accept={ACCEPTED.join(",")} className="hidden" aria-hidden tabIndex={-1}
        onChange={(e) => onFile(e.target.files?.[0])} />
      <Button icon={busy ? undefined : Upload} disabled={busy} onClick={() => input.current?.click()} aria-describedby="import-help">
        {busy ? (<><span className="ad-spin" aria-hidden />Importing…</>) : "Import file"}
      </Button>
    </>
  );
}

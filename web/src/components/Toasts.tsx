import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertTriangle, Check, X } from "lucide-react";

type Tone = "success" | "error";
interface Toast { id: number; tone: Tone; message: string }
const Ctx = createContext<(tone: Tone, message: string) => void>(() => {});

/** Success toasts leave after 4 s; errors stay until dismissed (spec/04 General rules). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const push = useCallback((tone: Tone, message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, tone, message }]);
    if (tone === "success") setTimeout(() => dismiss(id), 4000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.tone === "error" ? "alert" : "status"}
            className={`flex w-[360px] max-w-[calc(100vw-48px)] items-start gap-3 rounded-md border px-4 py-3 text-[14px] leading-5 shadow-pop ${
              t.tone === "error" ? "border-danger-soft bg-danger-soft text-danger-ink" : "border-line bg-surface text-ink"}`}>
            <span className={`grid size-5 flex-none place-items-center rounded-full ${t.tone === "error" ? "bg-surface text-danger" : "bg-success-soft text-success"}`}>
              {t.tone === "error" ? <AlertTriangle size={14} strokeWidth={1.75} aria-hidden /> : <Check size={14} strokeWidth={1.75} aria-hidden />}
            </span>
            <p className="m-0 flex-1">{t.message}</p>
            {t.tone === "error" && (
              <button type="button" aria-label="Dismiss" className="grid size-6 place-items-center rounded-sm hover:bg-surface" onClick={() => dismiss(t.id)}>
                <X size={16} strokeWidth={1.75} aria-hidden />
              </button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

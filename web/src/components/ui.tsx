import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { Check, X, type LucideIcon } from "lucide-react";
import type { Role, UserColor } from "@ajaia/shared";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANT: Record<Variant, string> = {
  primary: "bg-ink text-on-ink border-ink hover:bg-ink-hover",
  secondary: "bg-surface text-ink border-line-strong hover:bg-surface-muted",
  ghost: "bg-transparent text-ink border-transparent hover:bg-surface-muted",
  danger: "bg-danger text-on-ink border-danger hover:opacity-90",
};

export function Button({
  variant = "secondary",
  size = "md",
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "md" | "sm"; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border font-medium disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" ? "h-control-md px-4 text-[15px]" : "h-control-sm px-3 text-[13px]",
        VARIANT[variant],
        className,
      )}
    >
      {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cx("inline-grid size-control-sm place-items-center rounded-sm text-body hover:bg-surface-muted hover:text-ink", className)}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden />
    </button>
  );
}

const AV_BG: Record<UserColor, string> = { alice: "bg-user-alice", bob: "bg-user-bob", carol: "bg-user-carol" };
export const initials = (name: string) => name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();

export function Avatar({ name, color, size = "sm", title, className }: { name: string; color: UserColor; size?: "sm" | "md"; title?: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      title={title ?? name}
      className={cx(
        "inline-grid flex-none place-items-center rounded-full font-semibold text-on-ink",
        size === "md" ? "size-avatar-md text-[13px]" : "size-avatar-sm text-[11px]",
        AV_BG[color],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export const ROLE_LABEL: Record<Role, string> = { owner: "Owner", editor: "Editor", viewer: "View only" };
const ROLE_CLS: Record<Role, string> = {
  owner: "bg-ink text-on-ink border-ink",
  editor: "bg-accent-soft text-accent-ink border-accent-soft",
  viewer: "bg-surface text-body border-line-strong",
};
export function RoleBadge({ role }: { role: Role }) {
  return <span className={cx("inline-flex h-[22px] items-center whitespace-nowrap rounded-sm border px-2 text-[12px] font-medium", ROLE_CLS[role])}>{ROLE_LABEL[role]}</span>;
}

export type SaveState = "saved" | "saving" | "failed" | "failed-final" | "conflict";
export function SaveStatus({ state, onRetry, onReload }: { state: SaveState; onRetry?: () => void; onReload?: () => void }) {
  const base = "inline-flex items-center gap-1.5 whitespace-nowrap text-meta";
  if (state === "saving") return <span role="status" className={cx(base, "text-muted")}><span className="ad-spin" aria-hidden />Saving…</span>;
  if (state === "failed") return <span role="status" className={cx(base, "text-danger")}>Save failed – retrying</span>;
  if (state === "failed-final")
    return <span role="status" className={cx(base, "text-danger")}>Save failed – <button type="button" className="font-medium underline" onClick={onRetry}>Retry</button></span>;
  if (state === "conflict")
    return <span role="status" className={cx(base, "text-danger")}>Changed elsewhere – <button type="button" className="font-medium underline" onClick={onReload}>Reload</button></span>;
  return <span role="status" className={cx(base, "text-muted")}><Check size={14} strokeWidth={1.75} aria-hidden />Saved</span>;
}

export type LiveState = "live" | "reconnecting" | "offline" | "connecting";
export function LiveStatus({ state }: { state: LiveState }) {
  const cls = { live: "text-success font-medium", reconnecting: "text-warning font-medium", offline: "text-muted", connecting: "text-muted" }[state];
  const label = { live: "Live", reconnecting: "Reconnecting…", offline: "Offline", connecting: "Connecting…" }[state];
  return (
    <span role="status" className={cx("inline-flex items-center gap-1.5 whitespace-nowrap text-meta", cls)}>
      {state === "connecting" ? <span className="ad-spin" aria-hidden /> : <span className="size-[7px] rounded-full bg-current" aria-hidden />}
      {label}
    </span>
  );
}

export interface PresencePerson { userId: string; name: string; color: UserColor; role: Role; you?: boolean }
export function PresenceBar({ people }: { people: PresencePerson[] }) {
  const shown = people.slice(0, 4);
  const extra = people.length - shown.length;
  return (
    <span className="inline-flex items-center" aria-label={`${people.length} ${people.length === 1 ? "person" : "people"} in this document`}>
      {shown.map((p, i) => (
        <Avatar key={p.userId} name={p.name} color={p.color} title={`${p.name}${p.you ? " (You)" : ""} · ${ROLE_LABEL[p.role]}`}
          className={cx("box-content border-2 border-surface", i > 0 && "-ml-1.5")} />
      ))}
      {extra > 0 && <span className="-ml-1.5 box-content inline-grid size-avatar-sm place-items-center rounded-full border-2 border-surface bg-surface-muted text-[11px] font-semibold text-body">+{extra}</span>}
    </span>
  );
}

export function Banner({ tone, children, action }: { tone: "warning" | "danger" | "neutral"; children: ReactNode; action?: ReactNode }) {
  const cls = { warning: "bg-warning-soft text-warning-ink", danger: "bg-danger-soft text-danger-ink", neutral: "bg-surface-muted text-body" }[tone];
  return (
    <div role={tone === "neutral" ? "status" : "alert"} className={cx("flex items-center justify-between gap-4 rounded-md px-4 py-3 text-[14px] leading-5", cls)}>
      <span>{children}</span>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, actions }: { icon: LucideIcon; title: string; text: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <Icon size={48} strokeWidth={1.75} className="text-muted" aria-hidden />
      <h2 className="m-0 font-serif text-dialog-title text-ink">{title}</h2>
      <p className="m-0 max-w-[420px] text-muted">{text}</p>
      {actions && <div className="mt-2 flex gap-3">{actions}</div>}
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-3.5 animate-pulse rounded-sm bg-surface-muted" style={{ width: `${90 - ((i * 17) % 50)}%` }} />
      ))}
    </div>
  );
}

/** Modal dialog: Esc closes, focus moves inside and is kept there, focus returns on close. */
export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current!;
    const focusables = () => [...el.querySelectorAll<HTMLElement>("button, [href], input, select, textarea")].filter((n) => !n.hasAttribute("disabled"));
    (focusables()[1] ?? focusables()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); prev?.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-scrim px-8 pt-[120px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="dlg-title" className="flex w-full max-w-[520px] flex-col rounded-md bg-surface shadow-dialog">
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <h2 id="dlg-title" className="m-0 font-serif text-dialog-title text-ink">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <div className="flex flex-col gap-4 px-6 pb-6 pt-2">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

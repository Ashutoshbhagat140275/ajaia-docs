import type { UserPublic } from "@ajaia/shared";

/** Per tab on purpose: be Alice in one tab and Bob in another to try sharing in one browser. */
const KEY = "ajaia.session";
export interface Session {
  token: string;
  user: UserPublic;
}

export function getSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function setSession(s: Session) {
  sessionStorage.setItem(KEY, JSON.stringify(s));
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
}

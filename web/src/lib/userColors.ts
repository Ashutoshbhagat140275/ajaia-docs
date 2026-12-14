import type { UserColor } from "@ajaia/shared";

/** Live cursors need a real color value; read it from the design tokens so there is one source. */
export function userHex(color: UserColor): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--color-user-${color}`).trim();
  return v || "currentColor";
}

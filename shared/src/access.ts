/** The single source of truth for who may do what (spec/02 Access rules). */
export type Role = "owner" | "editor" | "viewer";
export type ShareRole = "editor" | "viewer";
export type Action = "read" | "edit" | "rename" | "share" | "delete" | "liveJoin" | "liveEdit";

const RULES: Record<Action, readonly Role[]> = {
  read: ["owner", "editor", "viewer"],
  edit: ["owner", "editor"],
  rename: ["owner"],
  share: ["owner"],
  delete: ["owner"],
  liveJoin: ["owner", "editor", "viewer"],
  liveEdit: ["owner", "editor"],
};

export function can(role: Role | null | undefined, action: Action): boolean {
  return role != null && RULES[action].includes(role);
}

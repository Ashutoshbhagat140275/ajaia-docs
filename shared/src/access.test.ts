import { describe, expect, it } from "vitest";
import { can, type Action, type Role } from "./access";
import { isSafeHref } from "./editor";

const table: Record<Action, [owner: boolean, editor: boolean, viewer: boolean, none: boolean]> = {
  read: [true, true, true, false],
  edit: [true, true, false, false],
  rename: [true, false, false, false],
  share: [true, false, false, false],
  delete: [true, false, false, false],
  liveJoin: [true, true, true, false],
  liveEdit: [true, true, false, false],
};

describe("can() matches spec/02 Access rules", () => {
  const roles: (Role | null)[] = ["owner", "editor", "viewer", null];
  for (const [action, expected] of Object.entries(table)) {
    it(action, () => {
      expect(roles.map((r) => can(r, action as Action))).toEqual(expected);
    });
  }
});

describe("isSafeHref", () => {
  it("allows http, https, mailto only", () => {
    expect(isSafeHref("https://ajaia.test")).toBe(true);
    expect(isSafeHref("mailto:bob@ajaia.test")).toBe(true);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,x")).toBe(false);
    expect(isSafeHref("")).toBe(false);
  });
});

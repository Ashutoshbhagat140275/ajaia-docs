export type UserColor = "alice" | "bob" | "carol";

export interface UserPublic {
  userId: string;
  name: string;
  email: string;
  color: UserColor;
}

/** Fixed demo users (spec/02 Seeded users). Nobody signs up. */
export const SEEDED_USERS: readonly UserPublic[] = [
  { userId: "u_alice", name: "Alice Rao", email: "alice@ajaia.test", color: "alice" },
  { userId: "u_bob", name: "Bob Mehta", email: "bob@ajaia.test", color: "bob" },
  { userId: "u_carol", name: "Carol Diaz", email: "carol@ajaia.test", color: "carol" },
];

export function findUserById(userId: string): UserPublic | undefined {
  return SEEDED_USERS.find((u) => u.userId === userId);
}

export function findUserByEmail(email: string): UserPublic | undefined {
  const e = email.trim().toLowerCase();
  return SEEDED_USERS.find((u) => u.email === e);
}

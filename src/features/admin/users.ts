import { isOneOf, isRecord, isTimestamp } from "@/lib/guards";

export const ADMIN_ROLES = ["owner", "admin"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(value: unknown): value is AdminRole {
  return isOneOf(ADMIN_ROLES, value);
}

export interface AdminUser {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  transactionCount: number;
  goalCount: number;
  adminRole: AdminRole | null;
}

export interface UserSummary {
  total: number;
  newThisWeek: number;
  activeThisWeek: number;
  withData: number;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function toCount(value: unknown): number {
  const count = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 0;
  return Number.isFinite(count) && count >= 0 ? count : 0;
}

/** Validasi baris dari fungsi database admin_list_users. */
export function rowToAdminUser(row: unknown): AdminUser | null {
  if (!isRecord(row) || typeof row.id !== "string" || !isTimestamp(row.created_at)) return null;
  return {
    id: row.id,
    email: typeof row.email === "string" && row.email ? row.email : "(tanpa email)",
    createdAt: row.created_at,
    lastSignInAt: isTimestamp(row.last_sign_in_at) ? row.last_sign_in_at : null,
    transactionCount: toCount(row.transaction_count),
    goalCount: toCount(row.goal_count),
    adminRole: isAdminRole(row.admin_role) ? row.admin_role : null,
  };
}

export function summarizeUsers(users: readonly AdminUser[], now: Date): UserSummary {
  const since = now.getTime() - WEEK_MS;
  return {
    total: users.length,
    newThisWeek: users.filter((user) => Date.parse(user.createdAt) >= since).length,
    activeThisWeek: users.filter(
      (user) => user.lastSignInAt !== null && Date.parse(user.lastSignInAt) >= since,
    ).length,
    withData: users.filter((user) => user.transactionCount > 0 || user.goalCount > 0).length,
  };
}

export function filterUsers(users: readonly AdminUser[], query: string): AdminUser[] {
  const search = query.trim().toLocaleLowerCase("id-ID");
  if (!search) return [...users];
  return users.filter((user) => user.email.toLocaleLowerCase("id-ID").includes(search));
}
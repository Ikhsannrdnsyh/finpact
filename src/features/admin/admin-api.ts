import type { SupabaseClient } from "@supabase/supabase-js";
import { fromSupabaseError } from "@/data/errors";
import { isAdminRole, rowToAdminUser, type AdminRole, type AdminUser } from "./users";

/** Peran akun yang sedang masuk, atau null bila bukan pengelola. Tidak pernah melempar error. */
export async function fetchAdminRole(supabase: SupabaseClient): Promise<AdminRole | null> {
  try {
    const { data, error } = await supabase.rpc("my_admin_role");
    return !error && isAdminRole(data) ? data : null;
  } catch {
    return null;
  }
}

export async function fetchAdminUsers(supabase: SupabaseClient): Promise<AdminUser[]> {
  const { data, error } = await supabase.rpc("admin_list_users");
  if (error) throw fromSupabaseError(error);
  if (!Array.isArray(data)) return [];
  return data.map(rowToAdminUser).filter((user): user is AdminUser => user !== null);
}

/** Hanya pemilik; dicek ulang oleh database. */
export async function setAdminAccess(
  supabase: SupabaseClient,
  userId: string,
  makeAdmin: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("owner_set_admin", {
    p_user_id: userId,
    p_make_admin: makeAdmin,
  });
  if (error) throw fromSupabaseError(error);
}
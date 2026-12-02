import type { SupabaseClient } from "@supabase/supabase-js";
import { fromSupabaseError } from "@/data/errors";
import { rowToAdminUser, type AdminUser } from "./users";

/** true hanya bila akun yang sedang masuk terdaftar di tabel admins. Tidak pernah melempar error. */
export async function fetchIsAdmin(supabase: SupabaseClient): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("is_admin");
    return !error && data === true;
  } catch {
    return false;
  }
}

export async function fetchAdminUsers(supabase: SupabaseClient): Promise<AdminUser[]> {
  const { data, error } = await supabase.rpc("admin_list_users");
  if (error) throw fromSupabaseError(error);
  if (!Array.isArray(data)) return [];
  return data.map(rowToAdminUser).filter((user): user is AdminUser => user !== null);
}
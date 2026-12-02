import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/use-auth";
import { createClient } from "@/lib/supabase/client";
import { fetchAdminRole } from "./admin-api";
import type { AdminRole } from "./users";

/** "checking" = masih dicek. Hanya untuk tampilan; keamanan ada di fungsi database. */
export type AdminAccess = "checking" | "none" | AdminRole;

export function useAdminAccess(): AdminAccess {
  const auth = useAuth();
  const userId = auth.status === "ready" ? (auth.user?.id ?? null) : null;
  const [result, setResult] = useState<{ userId: string; role: AdminRole | null } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void fetchAdminRole(supabase).then((role) => {
      if (!cancelled) setResult({ userId, role });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (auth.status === "disabled") return "none";
  if (auth.status === "loading") return "checking";
  if (!userId) return "none";
  if (!result || result.userId !== userId) return "checking";
  return result.role ?? "none";
}
import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/use-auth";
import { createClient } from "@/lib/supabase/client";
import { fetchIsAdmin } from "./admin-api";

/**
 * null = masih dicek, true/false = hasil.
 * Hanya untuk menampilkan menu; keamanan sebenarnya ada di fungsi database.
 */
export function useIsAdmin(): boolean | null {
  const auth = useAuth();
  const userId = auth.status === "ready" ? (auth.user?.id ?? null) : null;
  const [result, setResult] = useState<{ userId: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void fetchIsAdmin(supabase).then((isAdmin) => {
      if (!cancelled) setResult({ userId, isAdmin });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (auth.status === "disabled") return false;
  if (auth.status === "loading") return null;
  if (!userId) return false;
  return result?.userId === userId ? result.isAdmin : null;
}
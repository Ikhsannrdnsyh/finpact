"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloudOff, Copy, RotateCw, Search, ShieldAlert, ShieldOff, ShieldPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert, type Feedback } from "@/components/ui/Alert";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextInput } from "@/components/ui/FormField";
import { LoadingState } from "@/components/ui/LoadingState";
import { getErrorMessage } from "@/data/errors";
import { useAuth } from "@/features/auth/use-auth";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { fetchAdminUsers, setAdminAccess } from "../admin-api";
import { useAdminAccess } from "../use-admin-access";
import { filterUsers, summarizeUsers, type AdminRole, type AdminUser } from "../users";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; users: AdminUser[]; loadedAt: Date };

interface PendingChange {
  user: AdminUser;
  makeAdmin: boolean;
}

export function AdminView() {
  const auth = useAuth();
  const access = useAdminAccess();

  if (auth.status === "loading" || access === "checking") return <LoadingState />;
  if (access === "none" || auth.status !== "ready" || !auth.user) {
    return (
      <Card>
        <EmptyState
          icon={ShieldAlert}
          title="Khusus pengelola"
          description="Halaman ini hanya bisa dibuka oleh akun pengelola FinPact."
          action={
            <Link href="/" className={buttonClasses("primary")}>
              Ke Home
            </Link>
          }
        />
      </Card>
    );
  }
  return <AdminDashboard currentUserId={auth.user.id} isOwner={access === "owner"} />;
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </Card>
  );
}

function RoleBadge({ role }: { role: AdminRole }) {
  return (
    <span className="rounded-full bg-income-light px-2 py-0.5 text-xs font-semibold text-income">
      {role === "owner" ? "Pemilik" : "Admin"}
    </span>
  );
}

function AdminDashboard({ currentUserId, isOwner }: { currentUserId: string; isOwner: boolean }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [copyFeedback, setCopyFeedback] = useState<Feedback | null>(null);
  const [actionFeedback, setActionFeedback] = useState<Feedback | null>(null);
  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    fetchAdminUsers(supabase).then(
      (users) => {
        if (!cancelled) setState({ status: "ready", users, loadedAt: new Date() });
      },
      (error: unknown) => {
        if (!cancelled) setState({ status: "error", message: getErrorMessage(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setCopyFeedback(null);
    setState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }

  async function copyEmails(users: readonly AdminUser[]) {
    try {
      await navigator.clipboard.writeText(users.map((user) => user.email).join("\n"));
      setCopyFeedback({ kind: "success", message: `${users.length} email disalin.` });
    } catch {
      setCopyFeedback({ kind: "error", message: "Gagal menyalin. Salin manual dari daftar di bawah." });
    }
  }

  async function confirmChange() {
    if (!pendingChange || isSaving) return;
    const supabase = createClient();
    if (!supabase) return;
    const { user, makeAdmin } = pendingChange;

    setIsSaving(true);
    try {
      await setAdminAccess(supabase, user.id, makeAdmin);
      setActionFeedback({
        kind: "success",
        message: makeAdmin ? `${user.email} sekarang menjadi admin.` : `Akses admin ${user.email} sudah dicabut.`,
      });
      setPendingChange(null);
      reload();
    } catch (error) {
      setActionFeedback({ kind: "error", message: getErrorMessage(error) });
      setPendingChange(null);
    } finally {
      setIsSaving(false);
    }
  }

  const header = (
    <PageHeader
      title="Admin"
      description={
        isOwner
          ? "Pantau akun yang terdaftar dan atur siapa saja yang menjadi admin."
          : "Pantau akun yang terdaftar di FinPact."
      }
      action={
        <Button variant="secondary" onClick={reload} disabled={state.status === "loading"}>
          <RotateCw className="size-4" />
          Muat ulang
        </Button>
      }
    />
  );

  if (state.status === "loading") {
    return (
      <>
        {header}
        <LoadingState label="Memuat daftar akun..." />
      </>
    );
  }

  if (state.status === "error") {
    return (
      <>
        {header}
        <Card>
          <EmptyState
            icon={CloudOff}
            title="Daftar akun belum bisa dimuat"
            description={state.message}
            action={<Button onClick={reload}>Coba lagi</Button>}
          />
        </Card>
      </>
    );
  }

  const summary = summarizeUsers(state.users, state.loadedAt);
  const visibleUsers = filterUsers(state.users, query);
  const adminCount = state.users.filter((user) => user.adminRole !== null).length;

  return (
    <div className="space-y-6">
      {header}

      {actionFeedback && <Alert feedback={actionFeedback} onDismiss={() => setActionFeedback(null)} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total akun" value={summary.total} />
        <StatCard label="Baru (7 hari)" value={summary.newThisWeek} />
        <StatCard label="Aktif (7 hari)" value={summary.activeThisWeek} />
        <StatCard label="Sudah mencatat" value={summary.withData} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative sm:w-80">
            <label htmlFor="admin-search" className="sr-only">
              Cari email
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <TextInput
              id="admin-search"
              type="search"
              placeholder="Cari email..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => void copyEmails(visibleUsers)}
            disabled={visibleUsers.length === 0}
          >
            <Copy className="size-4" />
            Salin {visibleUsers.length} email
          </Button>
        </div>

        <p className="mt-3 text-sm text-muted">
          {adminCount} pengelola ·{" "}
          {isOwner
            ? "Gunakan tombol di setiap akun untuk menambah atau mencabut admin."
            : "Hanya pemilik yang bisa menambah atau mencabut admin."}
        </p>

        {copyFeedback && (
          <div className="mt-3">
            <Alert feedback={copyFeedback} onDismiss={() => setCopyFeedback(null)} />
          </div>
        )}

        {visibleUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={state.users.length === 0 ? "Belum ada akun" : "Email tidak ditemukan"}
            description={
              state.users.length === 0 ? "Akun yang mendaftar akan muncul di sini." : "Coba kata kunci lain."
            }
          />
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {visibleUsers.map((user) => {
              const canManage = isOwner && user.id !== currentUserId && user.adminRole !== "owner";
              const isAdmin = user.adminRole === "admin";
              return (
                <li key={user.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="break-all">{user.email}</span>
                      {user.adminRole && <RoleBadge role={user.adminRole} />}
                      {user.id === currentUserId && (
                        <span className="rounded-full bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
                          Kamu
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      Daftar {formatDateTime(user.createdAt)} · Terakhir masuk{" "}
                      {user.lastSignInAt ? formatDateTime(user.lastSignInAt) : "belum pernah"}
                    </p>
                    <p className="text-sm text-muted">
                      {user.transactionCount} transaksi · {user.goalCount} target
                    </p>
                  </div>
                  {canManage && (
                    <Button
                      size="sm"
                      variant={isAdmin ? "ghost" : "secondary"}
                      className="self-start sm:self-center"
                      onClick={() => setPendingChange({ user, makeAdmin: !isAdmin })}
                    >
                      {isAdmin ? <ShieldOff className="size-4" /> : <ShieldPlus className="size-4" />}
                      {isAdmin ? "Cabut admin" : "Jadikan admin"}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="text-xs text-muted">
        Halaman ini hanya menampilkan email dan aktivitas akun, bukan isi catatan keuangan siswa.
      </p>

      <ConfirmDialog
        open={pendingChange !== null}
        title={pendingChange?.makeAdmin ? "Jadikan admin?" : "Cabut akses admin?"}
        description={
          pendingChange
            ? pendingChange.makeAdmin
              ? `${pendingChange.user.email} akan bisa membuka halaman Admin dan melihat daftar email semua akun.`
              : `${pendingChange.user.email} tidak bisa lagi membuka halaman Admin. Akun dan datanya tidak berubah.`
            : ""
        }
        tone={pendingChange?.makeAdmin ? "primary" : "danger"}
        confirmLabel={pendingChange?.makeAdmin ? "Jadikan admin" : "Cabut akses"}
        pendingLabel="Menyimpan..."
        pending={isSaving}
        onConfirm={() => void confirmChange()}
        onCancel={() => setPendingChange(null)}
      />
    </div>
  );
}
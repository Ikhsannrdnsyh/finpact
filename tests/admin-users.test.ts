import { describe, expect, it } from "vitest";
import { filterUsers, rowToAdminUser, summarizeUsers, type AdminUser } from "@/features/admin/users";

const NOW = new Date("2026-12-01T08:00:00.000Z");

const users: AdminUser[] = [
  {
    id: "a",
    email: "siswa.baru@contoh.com",
    createdAt: "2026-11-30T05:00:00.000Z",
    lastSignInAt: "2026-11-30T06:00:00.000Z",
    transactionCount: 3,
    goalCount: 0,
  },
  {
    id: "b",
    email: "lama@contoh.com",
    createdAt: "2026-10-01T05:00:00.000Z",
    lastSignInAt: null,
    transactionCount: 0,
    goalCount: 0,
  },
  {
    id: "c",
    email: "Rajin@Contoh.com",
    createdAt: "2026-11-01T05:00:00.000Z",
    lastSignInAt: "2026-11-29T05:00:00.000Z",
    transactionCount: 0,
    goalCount: 1,
  },
];

describe("summarizeUsers", () => {
  it("menghitung total, baru, aktif, dan yang sudah mencatat", () => {
    expect(summarizeUsers(users, NOW)).toEqual({ total: 3, newThisWeek: 1, activeThisWeek: 2, withData: 2 });
  });
});

describe("filterUsers", () => {
  it("mencari email tanpa peka huruf besar", () => {
    expect(filterUsers(users, "RAJIN").map((user) => user.id)).toEqual(["c"]);
    expect(filterUsers(users, "  ")).toHaveLength(3);
  });
});

describe("rowToAdminUser", () => {
  it("memetakan baris database dan merapikan nilai kosong", () => {
    expect(
      rowToAdminUser({
        id: "x",
        email: null,
        created_at: "2026-11-01T00:00:00+00:00",
        last_sign_in_at: null,
        transaction_count: "5",
        goal_count: 2,
      }),
    ).toEqual({
      id: "x",
      email: "(tanpa email)",
      createdAt: "2026-11-01T00:00:00+00:00",
      lastSignInAt: null,
      transactionCount: 5,
      goalCount: 2,
    });
  });

  it("menolak baris rusak", () => {
    expect(rowToAdminUser(null)).toBeNull();
    expect(rowToAdminUser({ id: 1, created_at: "bukan tanggal" })).toBeNull();
  });
});
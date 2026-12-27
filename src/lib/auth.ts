import "server-only";
import { compare } from "bcryptjs";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { verifyPassword } from "better-auth/crypto";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "../generated/prisma/client";
import { db } from "./db";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL,
  database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    password: {
      // Akun pindahan dari Supabase Auth menyimpan hash bcrypt; akun baru memakai bawaan Better Auth.
      verify: ({ hash, password }) =>
        hash.startsWith("$2") ? compare(password, hash) : verifyPassword({ hash, password }),
    },
  },
  user: {
    additionalFields: {
      nisn: { type: "string", required: false },
      kelas: { type: "string", required: false },
      phone: { type: "string", required: false },
      notifyWhatsapp: { type: "boolean", required: false, defaultValue: false },
      // Peran TIDAK pernah dibaca dari isian pendaftaran.
      role: { type: "string", required: false, defaultValue: "siswa", input: false },
    },
  },
  plugins: [nextCookies()], // harus terakhir: menulis cookie sesi dari server action
});

export type { Role };

export async function getSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { profile: null };
  const profile = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true, name: true, nisn: true, kelas: true, role: true, phone: true, approved: true,
      telegramChatId: true, notifyWhatsapp: true, notifyTelegram: true,
    },
  });
  return { profile };
}

export type Profile = NonNullable<Awaited<ReturnType<typeof getSession>>["profile"]>;

export async function requireRole(...roles: Role[]) {
  const { profile } = await getSession();
  if (!profile) redirect("/login");
  if (profile.role === "siswa" && !profile.approved) redirect("/menunggu");
  if (roles.length && !roles.includes(profile.role)) redirect("/dashboard");
  return { profile };
}

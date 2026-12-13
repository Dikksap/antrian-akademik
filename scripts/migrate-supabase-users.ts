/**
 * Menyalin akun Supabase Auth (auth.users + public.profiles) ke tabel Better Auth, beserta hash
 * kata sandinya. Data lama hanya dibaca. Tanpa --apply hanya menampilkan rencana.
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Role } from "../src/generated/prisma/client";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL, options: "-c TimeZone=UTC" }),
});
const apply = process.argv.includes("--apply");

type Old = {
  id: string; email: string; password: string | null; created_at: Date;
  name: string; nim: string | null; role: Role; phone: string | null;
  telegram_chat_id: bigint | null; notify_whatsapp: boolean; notify_telegram: boolean;
};

const old = await db.$queryRaw<Old[]>`
  SELECT u.id::text AS id, lower(u.email) AS email, u.encrypted_password AS password, u.created_at,
         p.full_name AS name, p.nim, p.role::text AS role, p.phone, p.telegram_chat_id,
         p.notify_whatsapp, p.notify_telegram
  FROM auth.users u JOIN public.profiles p ON p.id = u.id
  WHERE u.email IS NOT NULL
  ORDER BY u.created_at`;

await db.$transaction(async (tx) => {
  for (const u of old) {
    const label = `${u.email} (${u.role})`;
    const clash = await tx.user.findFirst({
      where: {
        OR: [
          { id: u.id },
          { email: u.email },
          ...(u.nim ? [{ nim: u.nim }] : []),
          ...(u.telegram_chat_id !== null ? [{ telegramChatId: u.telegram_chat_id }] : []),
        ],
      },
      select: { email: true },
    });
    if (clash) {
      console.log(`lewati  ${label}: bentrok dengan akun ${clash.email}`);
      continue;
    }
    if (!u.password) {
      console.log(`lewati  ${label}: tidak punya kata sandi`);
      continue;
    }
    console.log(`${apply ? "pindah " : "rencana"} ${label}`);
    if (!apply) continue;
    await tx.user.create({
      data: {
        id: u.id,
        email: u.email,
        emailVerified: true,
        name: u.name,
        nim: u.nim,
        role: u.role,
        phone: u.phone,
        telegramChatId: u.telegram_chat_id,
        notifyWhatsapp: u.notify_whatsapp,
        notifyTelegram: u.notify_telegram,
        createdAt: u.created_at,
        accounts: {
          create: { id: randomUUID(), accountId: u.id, providerId: "credential", password: u.password },
        },
      },
    });
  }
}, { timeout: 60_000 });

await db.$disconnect();

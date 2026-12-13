"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth, requireRole } from "@/lib/auth";
import { dispatchSafely } from "@/lib/notifications/dispatch";
import { normalizePhone } from "@/lib/notifications/phone";
import * as accounts from "@/lib/queue/accounts";
import * as admin from "@/lib/queue/admin";
import { userMessage } from "@/lib/queue/common";
import * as tickets from "@/lib/queue/tickets";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Kembali ke halaman asal dengan pesan. */
function back(path: string, kind: "error" | "ok", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

/** Menjalankan aksi; hasilnya pesan galat yang aman ditampilkan, atau null. */
async function attempt(action: () => Promise<unknown>): Promise<string | null> {
  try {
    await action();
    return null;
  } catch (e) {
    return userMessage(e);
  }
}

function finish(path: string, error: string | null, success?: string): void {
  if (error) back(path, "error", error);
  revalidatePath(path.split("?")[0]);
  if (success) back(path, "ok", success);
  redirect(path);
}

// ───────── Autentikasi ─────────

export async function signIn(form: FormData) {
  try {
    await auth.api.signInEmail({
      body: { email: str(form, "email"), password: String(form.get("password")) },
      headers: await headers(),
    });
  } catch {
    back("/login", "error", "Email atau kata sandi salah");
  }
  redirect("/dashboard");
}

export async function signUp(form: FormData) {
  const phone = normalizePhone(str(form, "phone"));
  if (!phone) back("/daftar", "error", "Nomor WhatsApp tidak valid");
  try {
    await auth.api.signUpEmail({
      body: {
        email: str(form, "email"),
        password: String(form.get("password")),
        name: str(form, "full_name"),
        nim: str(form, "nim") || undefined,
        phone,
        notifyWhatsapp: form.get("consent") === "on",
      },
      headers: await headers(),
    });
  } catch {
    back("/daftar", "error", "Pendaftaran gagal. Periksa data; NIM atau email mungkin sudah terdaftar.");
  }
  redirect("/dashboard");
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

// ───────── Mahasiswa ─────────

export async function takeTicket(form: FormData) {
  const { profile } = await requireRole();
  const error = await attempt(() => tickets.takeTicket(profile.id, Number(str(form, "service_id"))));
  if (!error) after(dispatchSafely);
  finish("/dashboard", error, "Nomor antrian berhasil diambil");
}

export async function cancelTicket(form: FormData) {
  const { profile } = await requireRole();
  const error = await attempt(() => tickets.cancelTicket(profile.id, str(form, "ticket_id")));
  if (!error) after(dispatchSafely);
  finish("/dashboard", error, "Antrian dibatalkan");
}

export async function saveSettings(form: FormData) {
  const { profile } = await requireRole();
  const raw = str(form, "phone");
  const phone = raw ? normalizePhone(raw) : null;
  if (raw && !phone) back("/pengaturan", "error", "Nomor WhatsApp tidak valid");
  const error = await attempt(() =>
    accounts.saveProfile(profile.id, {
      name: str(form, "full_name"),
      phone,
      notifyWhatsapp: form.get("notify_whatsapp") === "on",
      notifyTelegram: form.get("notify_telegram") === "on",
    }),
  );
  finish("/pengaturan", error, "Pengaturan disimpan");
}

export async function connectTelegram() {
  const { profile } = await requireRole();
  const bot = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
  if (!bot) back("/pengaturan", "error", "Bot Telegram belum dikonfigurasi");
  let token = "";
  const error = await attempt(async () => {
    token = await accounts.createTelegramLinkToken(profile.id);
  });
  if (error) back("/pengaturan", "error", error);
  redirect(`https://t.me/${bot}?start=${token}`);
}

export async function disconnectTelegram() {
  const { profile } = await requireRole();
  const error = await attempt(() => accounts.unlinkTelegram(profile.id));
  finish("/pengaturan", error, "Telegram diputuskan");
}

// ───────── Petugas ─────────

const officerPath = (form: FormData) =>
  `/petugas?loket=${Number(str(form, "counter_id"))}&layanan=${Number(str(form, "service_id"))}`;

export async function callNext(form: FormData) {
  const { profile } = await requireRole("petugas", "admin");
  const error = await attempt(() =>
    tickets.callNext(profile.id, Number(str(form, "counter_id")), Number(str(form, "service_id"))),
  );
  if (!error) after(dispatchSafely);
  finish(officerPath(form), error);
}

export async function updateTicket(form: FormData) {
  const { profile } = await requireRole("petugas", "admin");
  const error = await attempt(() =>
    tickets.updateTicket(profile.id, str(form, "ticket_id"), str(form, "action")),
  );
  if (!error) after(dispatchSafely);
  finish(officerPath(form), error);
}

// ───────── Admin ─────────

export async function saveService(form: FormData) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() =>
    admin.saveService(profile.id, Number(str(form, "id")), {
      code: str(form, "code").toUpperCase(),
      name: str(form, "name"),
      avgMinutes: Number(str(form, "avg_minutes")),
      dailyQuota: str(form, "daily_quota") ? Number(str(form, "daily_quota")) : null,
      isActive: form.get("is_active") === "on",
    }),
  );
  finish("/admin", error, "Layanan disimpan");
}

export async function saveCounter(form: FormData) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() =>
    admin.saveCounter(profile.id, Number(str(form, "id")), {
      name: str(form, "name"),
      isActive: form.get("is_active") === "on",
    }),
  );
  finish("/admin", error, "Loket disimpan");
}

export async function saveQueueSettings(form: FormData) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() =>
    admin.saveQueueSettings(profile.id, {
      nearThreshold: Number(str(form, "near_threshold")),
      openTime: str(form, "open_time"),
      closeTime: str(form, "close_time"),
    }),
  );
  finish("/admin", error, "Pengaturan antrian disimpan");
}

export async function setRole(form: FormData) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() =>
    accounts.setUserRole(profile.id, str(form, "user"), str(form, "role")),
  );
  finish("/admin", error, "Peran diperbarui");
}

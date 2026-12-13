"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireRole } from "@/lib/auth";
import { dispatchSafely } from "@/lib/notifications/dispatch";
import { normalizePhone } from "@/lib/notifications/phone";
import { createClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Kembali ke halaman asal dengan pesan. */
function back(path: string, kind: "error" | "ok", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

function finish(path: string, error: { message: string } | null, success?: string): void {
  if (error) back(path, "error", error.message);
  revalidatePath(path.split("?")[0]);
  if (success) back(path, "ok", success);
  redirect(path);
}

// ───────── Autentikasi ─────────

export async function signIn(form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(form, "email"),
    password: String(form.get("password")),
  });
  if (error) back("/login", "error", "Email atau kata sandi salah");
  redirect("/dashboard");
}

export async function signUp(form: FormData) {
  const phone = normalizePhone(str(form, "phone"));
  if (!phone) back("/daftar", "error", "Nomor WhatsApp tidak valid");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: str(form, "email"),
    password: String(form.get("password")),
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      data: {
        full_name: str(form, "full_name"),
        nim: str(form, "nim"),
        phone,
        notify_whatsapp: form.get("consent") === "on",
      },
    },
  });
  if (error) back("/daftar", "error", "Pendaftaran gagal. Periksa data; NIM atau email mungkin sudah terdaftar.");
  if (data.session) redirect("/dashboard");
  back("/login", "ok", "Periksa email Anda untuk konfirmasi akun");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ───────── Mahasiswa ─────────

export async function takeTicket(form: FormData) {
  const { supabase } = await requireRole();
  const { error } = await supabase.rpc("take_ticket", { p_service_id: Number(str(form, "service_id")) });
  if (!error) after(dispatchSafely);
  finish("/dashboard", error, "Nomor antrian berhasil diambil");
}

export async function cancelTicket(form: FormData) {
  const { supabase } = await requireRole();
  const { error } = await supabase.rpc("cancel_ticket", { p_ticket_id: str(form, "ticket_id") });
  if (!error) after(dispatchSafely);
  finish("/dashboard", error, "Antrian dibatalkan");
}

export async function saveSettings(form: FormData) {
  const { supabase, profile } = await requireRole();
  const raw = str(form, "phone");
  const phone = raw ? normalizePhone(raw) : null;
  if (raw && !phone) back("/pengaturan", "error", "Nomor WhatsApp tidak valid");
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: str(form, "full_name"),
      phone,
      notify_whatsapp: form.get("notify_whatsapp") === "on",
      notify_telegram: form.get("notify_telegram") === "on",
    })
    .eq("id", profile.id);
  finish("/pengaturan", error, "Pengaturan disimpan");
}

export async function connectTelegram() {
  const { supabase } = await requireRole();
  const bot = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
  if (!bot) back("/pengaturan", "error", "Bot Telegram belum dikonfigurasi");
  const { data, error } = await supabase.rpc("create_telegram_link_token");
  if (error) back("/pengaturan", "error", error.message);
  redirect(`https://t.me/${bot}?start=${data}`);
}

export async function disconnectTelegram() {
  const { supabase } = await requireRole();
  const { error } = await supabase.rpc("unlink_telegram");
  finish("/pengaturan", error, "Telegram diputuskan");
}

// ───────── Petugas ─────────

const officerPath = (form: FormData) =>
  `/petugas?loket=${Number(str(form, "counter_id"))}&layanan=${Number(str(form, "service_id"))}`;

export async function callNext(form: FormData) {
  const { supabase } = await requireRole("petugas", "admin");
  const { error } = await supabase.rpc("call_next", {
    p_counter_id: Number(str(form, "counter_id")),
    p_service_id: Number(str(form, "service_id")),
  });
  if (!error) after(dispatchSafely);
  finish(officerPath(form), error);
}

export async function updateTicket(form: FormData) {
  const { supabase } = await requireRole("petugas", "admin");
  const { error } = await supabase.rpc("update_ticket", {
    p_ticket_id: str(form, "ticket_id"),
    p_action: str(form, "action"),
  });
  if (!error) after(dispatchSafely);
  finish(officerPath(form), error);
}

// ───────── Admin ─────────

export async function saveService(form: FormData) {
  const { supabase } = await requireRole("admin");
  const id = Number(str(form, "id"));
  const row = {
    code: str(form, "code").toUpperCase(),
    name: str(form, "name"),
    avg_minutes: Number(str(form, "avg_minutes")),
    daily_quota: str(form, "daily_quota") ? Number(str(form, "daily_quota")) : null,
    is_active: form.get("is_active") === "on",
  };
  const { error } = id
    ? await supabase.from("services").update(row).eq("id", id)
    : await supabase.from("services").insert(row);
  finish("/admin", error, "Layanan disimpan");
}

export async function saveCounter(form: FormData) {
  const { supabase } = await requireRole("admin");
  const id = Number(str(form, "id"));
  const row = { name: str(form, "name"), is_active: form.get("is_active") === "on" };
  const { error } = id
    ? await supabase.from("counters").update(row).eq("id", id)
    : await supabase.from("counters").insert(row);
  finish("/admin", error, "Loket disimpan");
}

export async function saveQueueSettings(form: FormData) {
  const { supabase } = await requireRole("admin");
  const { error } = await supabase
    .from("settings")
    .update({
      near_threshold: Number(str(form, "near_threshold")),
      open_time: str(form, "open_time") || null,
      close_time: str(form, "close_time") || null,
    })
    .eq("id", 1);
  finish("/admin", error, "Pengaturan antrian disimpan");
}

export async function setRole(form: FormData) {
  const { supabase } = await requireRole("admin");
  const { error } = await supabase.rpc("set_user_role", {
    p_nim_or_email: str(form, "user"),
    p_role: str(form, "role"),
  });
  finish("/admin", error, "Peran diperbarui");
}

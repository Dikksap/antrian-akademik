"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth, requireRole } from "@/lib/auth";
import { dispatchSafely } from "@/lib/notifications/dispatch";
import { normalizePhone } from "@/lib/notifications/phone";
import * as accounts from "@/lib/loans/accounts";
import * as admin from "@/lib/loans/admin";
import { userMessage } from "@/lib/loans/common";
import * as loans from "@/lib/loans/loans";
import * as master from "@/lib/loans/master";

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
        nisn: str(form, "nisn") || undefined,
        kelas: str(form, "kelas") || undefined,
        phone,
        notifyWhatsapp: form.get("consent") === "on",
      },
      headers: await headers(),
    });
  } catch {
    back("/daftar", "error", "Pendaftaran gagal. Periksa data; NISN atau email mungkin sudah terdaftar.");
  }
  redirect("/dashboard");
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

// ───────── Siswa ─────────

export async function requestLoan(form: FormData) {
  const { profile } = await requireRole("siswa");
  const error = await attempt(() => loans.requestLoan(profile.id, Number(str(form, "item_id"))));
  if (!error) after(dispatchSafely);
  finish("/dashboard", error, "Permintaan dicatat. Lihat statusnya di Pinjaman saya");
}

export async function cancelLoan(form: FormData) {
  const { profile } = await requireRole("siswa");
  const error = await attempt(() => loans.cancelLoan(profile.id, str(form, "loan_id")));
  if (!error) after(dispatchSafely);
  finish("/dashboard", error, "Permintaan dibatalkan");
}

export async function saveSettings(form: FormData) {
  const { profile } = await requireRole("siswa");
  const raw = str(form, "phone");
  const phone = raw ? normalizePhone(raw) : null;
  if (raw && !phone) back("/pengaturan", "error", "Nomor WhatsApp tidak valid");
  const error = await attempt(() =>
    accounts.saveProfile(profile.id, {
      name: str(form, "full_name"),
      kelas: str(form, "kelas") || null,
      phone,
      notifyWhatsapp: form.get("notify_whatsapp") === "on",
      notifyTelegram: form.get("notify_telegram") === "on",
    }),
  );
  finish("/pengaturan", error, "Pengaturan disimpan");
}

export async function connectTelegram() {
  const { profile } = await requireRole("siswa");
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
  const { profile } = await requireRole("siswa");
  const error = await attempt(() => accounts.unlinkTelegram(profile.id));
  finish("/pengaturan", error, "Telegram diputuskan");
}

// ───────── Admin: peminjaman ─────────

export async function handOver(form: FormData) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() =>
    loans.handOver(profile.id, str(form, "loan_id"), str(form, "due_date") || undefined),
  );
  if (!error) after(dispatchSafely);
  finish("/admin/peminjaman", error, "Barang diserahkan");
}

export async function receiveBack(form: FormData) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() => loans.receiveBack(profile.id, str(form, "loan_id")));
  if (!error) after(dispatchSafely);
  finish("/admin/peminjaman", error, "Barang sudah diterima kembali");
}

// ───────── Admin: master data ─────────

/** Menjalankan aksi admin lalu kembali ke `path` dengan hasilnya. */
async function asAdmin(path: string, success: string, action: (adminId: string) => Promise<unknown>) {
  const { profile } = await requireRole("admin");
  const error = await attempt(() => action(profile.id));
  // Barang bisa berpindah giliran (stok bertambah, murid dinonaktifkan), jadi pesan langsung dikirim.
  if (!error) after(dispatchSafely);
  finish(path, error, success);
}

export async function saveItem(form: FormData) {
  const file = form.get("photo");
  await asAdmin("/admin/barang", "Barang disimpan", async (adminId) => {
    const photo =
      file instanceof File && file.size > 0
        ? new Uint8Array(await file.arrayBuffer())
        : form.get("remove_photo") === "on" ? null : undefined;
    await admin.saveItem(adminId, Number(str(form, "id")), {
      code: str(form, "code").toUpperCase(),
      name: str(form, "name"),
      categoryId: Number(str(form, "category_id")),
      description: str(form, "description"),
      stock: Number(str(form, "stock")),
      loanDays: Number(str(form, "loan_days")),
      isActive: form.get("is_active") === "on",
    }, photo);
  });
}

export async function deleteItem(form: FormData) {
  await asAdmin("/admin/barang", "Barang dihapus", (id) => admin.deleteItem(id, Number(str(form, "id"))));
}

export async function saveCategory(form: FormData) {
  await asAdmin("/admin/kategori", "Kategori disimpan", (id) =>
    master.saveCategory(id, Number(str(form, "id")), str(form, "name")),
  );
}

export async function deleteCategory(form: FormData) {
  await asAdmin("/admin/kategori", "Kategori dihapus", (id) => master.deleteCategory(id, Number(str(form, "id"))));
}

export async function saveClass(form: FormData) {
  await asAdmin("/admin/kelas", "Kelas disimpan", (id) =>
    master.saveClass(id, str(form, "current"), str(form, "name")),
  );
}

export async function deleteClass(form: FormData) {
  await asAdmin("/admin/kelas", "Kelas dihapus", (id) => master.deleteClass(id, str(form, "current")));
}

function studentInput(form: FormData) {
  const raw = str(form, "phone");
  const phone = raw ? normalizePhone(raw) : null;
  if (raw && !phone) back("/admin/siswa", "error", "Nomor WhatsApp tidak valid");
  return {
    name: str(form, "full_name"),
    email: str(form, "email"),
    nisn: str(form, "nisn"),
    kelas: str(form, "kelas"),
    phone,
  };
}

export async function createStudent(form: FormData) {
  const input = { ...studentInput(form), password: String(form.get("password")) };
  await asAdmin("/admin/siswa", "Murid ditambahkan", (id) => master.createStudent(id, input));
}

export async function updateStudent(form: FormData) {
  const input = studentInput(form);
  await asAdmin("/admin/siswa", "Data murid disimpan", (id) => master.updateStudent(id, str(form, "id"), input));
}

export async function approveStudent(form: FormData) {
  await asAdmin("/admin/siswa", "Akun disetujui", (id) => master.approveStudent(id, str(form, "id")));
}

export async function deactivateStudent(form: FormData) {
  await asAdmin("/admin/siswa", "Akun dinonaktifkan", (id) => master.deactivateStudent(id, str(form, "id")));
}

export async function resetPassword(form: FormData) {
  await asAdmin("/admin/siswa", "Kata sandi diganti", (id) =>
    master.resetPassword(id, str(form, "id"), String(form.get("password"))),
  );
}

export async function deleteStudent(form: FormData) {
  await asAdmin("/admin/siswa", "Akun dihapus", (id) => master.deleteStudent(id, str(form, "id")));
}

// ───────── Admin: akun ─────────

export async function setRole(form: FormData) {
  await asAdmin("/admin/akun", "Peran diperbarui", (id) =>
    accounts.setUserRole(id, str(form, "user"), str(form, "role")),
  );
}

export async function changePassword(form: FormData) {
  await requireRole("admin");
  try {
    await auth.api.changePassword({
      body: {
        currentPassword: String(form.get("current_password")),
        newPassword: String(form.get("new_password")),
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch {
    back("/admin/akun", "error", "Gagal. Periksa kata sandi lama; yang baru minimal 8 karakter");
  }
  back("/admin/akun", "ok", "Kata sandi diganti");
}

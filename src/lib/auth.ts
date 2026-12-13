import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Role = "mahasiswa" | "petugas" | "admin";
export type Profile = {
  id: string;
  full_name: string;
  nim: string | null;
  role: Role;
  phone: string | null;
  telegram_chat_id: number | null;
  notify_whatsapp: boolean;
  notify_telegram: boolean;
};

export async function getSession() {
  const supabase = await createClient();
  // getClaims() memverifikasi JWT secara lokal (kunci asimetris, JWKS ter-cache);
  // bila proyek masih memakai secret simetris, SDK otomatis kembali ke pemeriksaan server Auth.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { supabase, profile: null };
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return { supabase, profile: data as Profile | null };
}

export async function requireRole(...roles: Role[]) {
  const { supabase, profile } = await getSession();
  if (!profile) redirect("/login");
  if (roles.length && !roles.includes(profile.role)) redirect("/dashboard");
  return { supabase, profile };
}

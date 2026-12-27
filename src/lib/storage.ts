import "server-only";
import { AppError } from "./loans/common";

/** Foto barang di bucket Supabase Storage. Hanya server yang memegang kunci rahasianya. */
const BUCKET = "barang";

async function call(path: string, init: RequestInit = {}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const failed = new AppError("Penyimpanan foto gagal. Periksa pengaturan Supabase");
  if (!url || !key) throw failed;
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}/${encodeURIComponent(path)}`, {
    ...init,
    cache: "no-store",
    headers: { apikey: key, Authorization: `Bearer ${key}`, ...init.headers },
  }).catch(() => null);
  if (!response?.ok) {
    console.error("Supabase Storage", init.method ?? "GET", response?.status, await response?.text());
    throw failed;
  }
  return response;
}

export async function uploadPhoto(path: string, data: Uint8Array<ArrayBuffer>) {
  await call(path, { method: "POST", body: data, headers: { "Content-Type": "image/jpeg" } });
}

export const downloadPhoto = (path: string) => call(path);

export async function removePhoto(path: string) {
  await call(path, { method: "DELETE" });
}

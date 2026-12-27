import { noStoreJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { myLoans } from "@/lib/loans/loans";

export async function GET() {
  const { profile } = await getSession();
  if (!profile) return noStoreJson({ error: "Belum masuk" }, 401);
  if (profile.role === "siswa" && !profile.approved) return noStoreJson({ error: "Akses ditolak" }, 403);
  return noStoreJson(await myLoans(profile.id));
}

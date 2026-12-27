import { noStoreJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { officerBoard } from "@/lib/loans/loans";

export async function GET() {
  const { profile } = await getSession();
  if (!profile) return noStoreJson({ error: "Belum masuk" }, 401);
  if (profile.role !== "admin") return noStoreJson({ error: "Akses ditolak" }, 403);
  return noStoreJson(await officerBoard(profile.id));
}

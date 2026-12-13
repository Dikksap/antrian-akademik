import { noStoreJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { officerQueue } from "@/lib/queue/tickets";

export async function GET(request: Request) {
  const { profile } = await getSession();
  if (!profile) return noStoreJson({ error: "Belum masuk" }, 401);
  if (profile.role === "mahasiswa") return noStoreJson({ error: "Akses ditolak" }, 403);
  const params = new URL(request.url).searchParams;
  return noStoreJson(
    await officerQueue(profile.id, Number(params.get("loket")), Number(params.get("layanan"))),
  );
}

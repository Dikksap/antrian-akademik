import { noStoreJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { downloadPhoto } from "@/lib/storage";

/** Alamatnya membawa `?v=<nama objek>`, jadi foto yang diganti selalu punya alamat baru. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { profile } = await getSession();
  if (!profile) return noStoreJson({ error: "Belum masuk" }, 401);
  if (profile.role === "siswa" && !profile.approved) return noStoreJson({ error: "Akses ditolak" }, 403);

  const id = Number((await params).id);
  const item = Number.isInteger(id) && id > 0 && id < 2 ** 31
    ? await db.item.findUnique({ where: { id }, select: { photoPath: true } })
    : null;
  if (!item?.photoPath) return noStoreJson({ error: "Foto tidak ada" }, 404);

  const photo = await downloadPhoto(item.photoPath).catch(() => null);
  if (!photo) return noStoreJson({ error: "Foto tidak dapat dimuat" }, 502);
  return new Response(photo.body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

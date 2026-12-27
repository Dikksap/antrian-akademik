import { randomUUID } from "node:crypto";
import { db } from "../db";
import { removePhoto, uploadPhoto } from "../storage";
import { AppError, assertRole, transaction } from "./common";
import { lockItem, promote } from "./loans";

export type ItemInput = {
  code: string; name: string; categoryId: number; description: string;
  stock: number; loanDays: number; isActive: boolean;
};

const MAX_PHOTO = 500 * 1024;

/** Foto lama yang gagal dibuang hanya jadi sampah di bucket; data sudah benar, jadi cukup dicatat. */
async function discard(path: string | null | undefined) {
  if (!path) return;
  try {
    await removePhoto(path);
  } catch (error) {
    console.error("Gagal membuang foto", path, error);
  }
}

async function upload(photo: Uint8Array<ArrayBuffer>) {
  if (photo.length > MAX_PHOTO) throw new AppError("Ukuran foto terlalu besar");
  if (photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff) {
    throw new AppError("Foto harus berupa gambar JPEG");
  }
  const path = `${randomUUID()}.jpg`; // nama selalu baru, jadi aman disimpan lama di cache
  await uploadPhoto(path, photo);
  return path;
}

/**
 * `id` 0 = barang baru. Menambah stok langsung menaikkan antrian.
 * `photo`: tidak diisi = biarkan, `null` = hapus, byte = ganti.
 */
export async function saveItem(adminId: string, id: number, data: ItemInput, photo?: Uint8Array<ArrayBuffer> | null) {
  await assertRole(db, adminId, "admin");
  if (!data.code || !data.name) throw new AppError("Kode dan nama barang wajib diisi");
  const photoPath = photo && (await upload(photo));
  const values = { ...data, photoPath };
  let old: string | null = null;
  try {
    if (!id) await db.item.create({ data: values });
    else {
      await transaction(async (tx) => {
        await lockItem(tx, id);
        const before = await tx.item.findUniqueOrThrow({ where: { id }, select: { photoPath: true } });
        old = photoPath === undefined ? null : before.photoPath;
        await tx.item.update({ where: { id }, data: values });
        await promote(tx, id);
      });
    }
  } catch (error) {
    await discard(photoPath);
    throw error;
  }
  await discard(old);
}

export async function deleteItem(adminId: string, id: number) {
  await assertRole(db, adminId, "admin");
  const item = await transaction(async (tx) => {
    await lockItem(tx, id);
    if (await tx.loan.count({ where: { itemId: id } })) {
      throw new AppError("Barang punya riwayat pinjam. Sembunyikan saja dari katalog");
    }
    return tx.item.delete({ where: { id } });
  });
  await discard(item.photoPath);
}

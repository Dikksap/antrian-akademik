import { db } from "../db";
import { QueueError, assertRole } from "./common";

export async function saveService(
  adminId: string,
  id: number,
  data: { code: string; name: string; avgMinutes: number; dailyQuota: number | null; isActive: boolean },
) {
  await assertRole(db, adminId, "admin");
  if (id) await db.service.update({ where: { id }, data });
  else await db.service.create({ data });
}

export async function saveCounter(adminId: string, id: number, data: { name: string; isActive: boolean }) {
  await assertRole(db, adminId, "admin");
  if (id) await db.counter.update({ where: { id }, data });
  else await db.counter.create({ data });
}

/** Jam dalam format "HH:MM" (WIB); kosong = tanpa batasan. */
export async function saveQueueSettings(
  adminId: string,
  data: { nearThreshold: number; openTime: string; closeTime: string },
) {
  await assertRole(db, adminId, "admin");
  const time = (value: string) => {
    if (!value) return null;
    const date = new Date(`1970-01-01T${value}Z`);
    if (Number.isNaN(date.getTime())) throw new QueueError("Format jam tidak valid");
    return date;
  };
  await db.setting.update({
    where: { id: 1 },
    data: {
      nearThreshold: data.nearThreshold,
      openTime: time(data.openTime),
      closeTime: time(data.closeTime),
    },
  });
}

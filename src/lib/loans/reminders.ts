import { db } from "../db";
import { addDays, dateValue, todayWib, transaction } from "./common";
import { lockItem, promote } from "./loans";
import { enqueueNotification } from "./notify";

/** Dijalankan sekali sehari; aman diulang pada hari yang sama. */
export async function runReminders() {
  const today = todayWib();

  // Jatah hari D berlaku sampai akhir hari D+1.
  const stale = await db.loan.findMany({
    where: { status: "ready", readyAt: { lt: new Date(`${addDays(today, -1)}T00:00:00+07:00`) } },
    select: { id: true, itemId: true },
  });
  for (const { id, itemId } of stale) {
    await transaction(async (tx) => {
      await lockItem(tx, itemId);
      const { count } = await tx.loan.updateMany({
        where: { id, status: "ready" },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      if (!count) return;
      await enqueueNotification(tx, id, "expired");
      await promote(tx, itemId);
    });
  }

  const tomorrow = addDays(today, 1);
  const due = await db.loan.findMany({
    where: { status: "borrowed", dueDate: { lte: dateValue(tomorrow) } },
    select: { id: true, dueDate: true },
  });
  for (const { id, dueDate } of due) {
    const time = dueDate!.getTime();
    const event =
      time === dateValue(tomorrow).getTime() ? "due_soon" : time === dateValue(today).getTime() ? "due_today" : "overdue";
    await transaction(async (tx) => {
      // Bisa saja sudah dikembalikan sejak daftar di atas dibaca.
      if (await tx.loan.findFirst({ where: { id, status: "borrowed" } })) await enqueueNotification(tx, id, event);
    });
  }
  return { expired: stale.length, due: due.length };
}

import type { NotificationEvent, Payload } from "../notifications/templates";
import { dateValue, todayWib, type Tx } from "./common";

/** Menulis pesan ke outbox. Wajib dipanggil di transaksi yang sama dengan perubahan antrian. */
export async function enqueueNotification(tx: Tx, ticketId: string, event: NotificationEvent) {
  const t = await tx.ticket.findUniqueOrThrow({
    where: { id: ticketId },
    include: { user: true, service: true, counter: true },
  });
  const ahead = await tx.ticket.count({
    where: { serviceId: t.serviceId, serviceDate: t.serviceDate, status: "waiting", seq: { lt: t.seq } },
  });
  const payload: Payload = {
    name: t.user.name,
    code: t.code,
    service: t.service.name,
    counter: t.counter?.name ?? null,
    ahead,
  };

  const channels: ("whatsapp" | "telegram")[] = [];
  if (t.user.notifyWhatsapp && t.user.phone) channels.push("whatsapp");
  if (t.user.notifyTelegram && t.user.telegramChatId !== null) channels.push("telegram");

  await tx.notification.createMany({
    data: channels.map((channel) => ({
      ticketId: t.id,
      userId: t.userId,
      channel,
      event,
      payload,
      dedupeKey: `${t.id}:${event}:${t.callCount}:${channel === "whatsapp" ? "wa" : "tg"}`,
    })),
    skipDuplicates: true,
  });
}

/** Memberi tahu tiket yang sudah masuk N terdepan (sekali per tiket). */
export async function notifyNear(tx: Tx, serviceId: number) {
  const { nearThreshold } = await tx.setting.findUniqueOrThrow({ where: { id: 1 } });
  const front = await tx.ticket.findMany({
    where: { serviceId, serviceDate: dateValue(todayWib()), status: "waiting" },
    orderBy: { seq: "asc" },
    take: nearThreshold,
    select: { id: true, nearNotified: true },
  });
  for (const t of front) {
    if (t.nearNotified) continue;
    const { count } = await tx.ticket.updateMany({
      where: { id: t.id, nearNotified: false },
      data: { nearNotified: true },
    });
    if (count) await enqueueNotification(tx, t.id, "near");
  }
}

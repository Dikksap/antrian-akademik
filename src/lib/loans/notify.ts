import type { NotificationEvent, Payload } from "../notifications/templates";
import { dayText, todayWib, type Tx } from "./common";

/**
 * Menulis pesan ke outbox. Wajib dipanggil di transaksi yang sama dengan perubahan peminjaman.
 * Satu peristiwa per pinjaman hanya ditulis sekali sehari.
 */
export async function enqueueNotification(tx: Tx, loanId: string, event: NotificationEvent) {
  const loan = await tx.loan.findUniqueOrThrow({
    where: { id: loanId },
    include: { user: true, item: true },
  });
  const position =
    loan.status === "waiting"
      ? await tx.loan.count({ where: { itemId: loan.itemId, status: "waiting", seq: { lte: loan.seq } } })
      : null;
  const payload: Payload = {
    name: loan.user.name,
    item: loan.item.name,
    dueDate: loan.dueDate ? dayText(loan.dueDate) : null,
    position,
  };

  const channels: ("whatsapp" | "telegram")[] = [];
  if (loan.user.notifyWhatsapp && loan.user.phone) channels.push("whatsapp");
  if (loan.user.notifyTelegram && loan.user.telegramChatId !== null) channels.push("telegram");

  await tx.notification.createMany({
    data: channels.map((channel) => ({
      loanId: loan.id,
      userId: loan.userId,
      channel,
      event,
      payload,
      dedupeKey: `${loan.id}:${event}:${todayWib()}:${channel === "whatsapp" ? "wa" : "tg"}`,
    })),
    skipDuplicates: true,
  });
}

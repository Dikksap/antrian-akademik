import "server-only";
import { db } from "../db";
import { claimNotifications } from "../loans/outbox";
import { sendTelegram, sendWhatsApp, type SendResult } from "./providers";
import { renderMessage } from "./templates";

const MAX_ATTEMPTS = 3;

export async function dispatchNotifications(limit = 20) {
  const rows = await claimNotifications(limit);
  if (!rows.length) return { sent: 0, failed: 0 };

  const contacts = await db.user.findMany({
    where: { id: { in: rows.map((r) => r.user_id) } },
    select: { id: true, phone: true, telegramChatId: true },
  });

  let sent = 0;
  await Promise.all(
    rows.map(async (row) => {
      const c = contacts.find((x) => x.id === row.user_id);
      const text = renderMessage(row.event, row.payload);
      let result: SendResult;
      try {
        if (row.channel === "whatsapp" && c?.phone) result = await sendWhatsApp(c.phone, text);
        else if (row.channel === "telegram" && c?.telegramChatId != null)
          result = await sendTelegram(Number(c.telegramChatId), text);
        else result = { ok: false, error: "Kontak tidak tersedia", retryable: false };
      } catch (e) {
        result = { ok: false, error: e instanceof Error ? e.name : "unknown", retryable: true };
      }

      if (result.ok) sent++;
      await db.notification.update({
        where: { id: row.id },
        data: result.ok
          ? { status: "sent", sentAt: new Date(), lastError: null }
          : {
              status: result.retryable && row.attempts < MAX_ATTEMPTS ? "pending" : "failed",
              lastError: result.error,
              nextAttemptAt: new Date(Date.now() + row.attempts * 60_000),
            },
      });
    }),
  );
  return { sent, failed: rows.length - sent };
}

/** Dipanggil lewat after(): kegagalan kirim tidak boleh menggagalkan aksi antrian. */
export async function dispatchSafely() {
  try {
    await dispatchNotifications();
  } catch (e) {
    console.error("Dispatch notifikasi gagal:", e);
  }
}

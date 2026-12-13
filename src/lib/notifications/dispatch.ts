import "server-only";
import { createAdminClient } from "../supabase/admin";
import { sendTelegram, sendWhatsApp, type SendResult } from "./providers";
import { renderMessage, type NotificationEvent, type Payload } from "./templates";

type Row = {
  id: number;
  user_id: string;
  channel: "whatsapp" | "telegram";
  event: NotificationEvent;
  payload: Payload;
  attempts: number;
};

const MAX_ATTEMPTS = 3;

export async function dispatchNotifications(limit = 20) {
  const db = createAdminClient();
  const { data, error } = await db.rpc("claim_notifications", { p_limit: limit });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  if (!rows.length) return { sent: 0, failed: 0 };

  const { data: contacts, error: contactError } = await db
    .from("profiles")
    .select("id, phone, telegram_chat_id")
    .in("id", rows.map((r) => r.user_id));
  if (contactError) throw new Error(contactError.message);

  let sent = 0;
  await Promise.all(
    rows.map(async (row) => {
      const c = contacts?.find((x) => x.id === row.user_id);
      const text = renderMessage(row.event, row.payload);
      let result: SendResult;
      try {
        if (row.channel === "whatsapp" && c?.phone) result = await sendWhatsApp(c.phone, text);
        else if (row.channel === "telegram" && c?.telegram_chat_id)
          result = await sendTelegram(c.telegram_chat_id, text);
        else result = { ok: false, error: "Kontak tidak tersedia", retryable: false };
      } catch (e) {
        result = { ok: false, error: e instanceof Error ? e.name : "unknown", retryable: true };
      }

      if (result.ok) sent++;
      await db
        .from("notifications")
        .update(
          result.ok
            ? { status: "sent", sent_at: new Date().toISOString(), last_error: null }
            : {
                status: result.retryable && row.attempts < MAX_ATTEMPTS ? "pending" : "failed",
                last_error: result.error,
                next_attempt_at: new Date(Date.now() + row.attempts * 60_000).toISOString(),
              },
        )
        .eq("id", row.id);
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

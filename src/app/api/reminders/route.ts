import { runReminders } from "@/lib/loans/reminders";
import { dispatchNotifications } from "@/lib/notifications/dispatch";

export const maxDuration = 60;

/** Cron harian: buat pengingat, lalu kirim sampai antrean pesan habis atau waktunya hampir habis. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const reminders = await runReminders();

  const stopAt = Date.now() + 45_000;
  let sent = 0;
  let failed = 0;
  while (Date.now() < stopAt) {
    const batch = await dispatchNotifications(20);
    sent += batch.sent;
    failed += batch.failed;
    if (!batch.sent && !batch.failed) break;
  }
  return Response.json({ ...reminders, sent, failed });
}

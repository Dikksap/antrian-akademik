import { db } from "../db";
import type { NotificationEvent, Payload } from "../notifications/templates";

export type Claimed = {
  id: number;
  user_id: string;
  channel: "whatsapp" | "telegram";
  event: NotificationEvent;
  payload: Payload;
  attempts: number;
};

export async function claimNotifications(limit = 20): Promise<Claimed[]> {
  // Pesan yang sudah basi tidak dikirim.
  await db.$executeRaw`
    UPDATE antrian.notifications SET status = 'expired'
    WHERE status IN ('pending', 'sending') AND created_at < now() - interval '30 minutes'`;

  return db.$queryRaw<Claimed[]>`
    UPDATE antrian.notifications n
    SET status = 'sending', attempts = n.attempts + 1, locked_at = now()
    WHERE n.id IN (
      SELECT id FROM antrian.notifications
      WHERE (status = 'pending' AND next_attempt_at <= now())
         OR (status = 'sending' AND locked_at < now() - interval '2 minutes' AND attempts < 3)
      ORDER BY id
      LIMIT ${limit}::int
      FOR UPDATE SKIP LOCKED)
    RETURNING n.id, n.user_id, n.channel, n.event, n.payload, n.attempts`;
}

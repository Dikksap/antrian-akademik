import { sendTelegram } from "@/lib/notifications/providers";
import { createAdminClient } from "@/lib/supabase/admin";

type Update = { message?: { text?: string; chat: { id: number; type: string } } };

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }
  const update = (await request.json().catch(() => null)) as Update | null;
  const msg = update?.message;
  if (!msg?.text || msg.chat.type !== "private") return Response.json({ ok: true });

  const token = msg.text.match(/^\/start\s+([a-f0-9]{32})$/)?.[1];
  let reply = "Untuk menghubungkan akun, buka menu Pengaturan di aplikasi antrian.";
  if (token) {
    const { data, error } = await createAdminClient().rpc("link_telegram", {
      p_token: token,
      p_chat_id: msg.chat.id,
    });
    if (error) return new Response("Database error", { status: 500 }); // Telegram mencoba lagi
    reply = data
      ? "Akun berhasil dihubungkan. Notifikasi antrian akan dikirim ke sini."
      : "Tautan tidak berlaku atau kedaluwarsa. Buat tautan baru di menu Pengaturan.";
  }
  await sendTelegram(msg.chat.id, reply);
  return Response.json({ ok: true });
}

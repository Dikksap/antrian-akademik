import { sendTelegram } from "@/lib/notifications/providers";
import { linkTelegram } from "@/lib/loans/accounts";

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
  let reply = "Untuk menghubungkan akun, buka menu Pengaturan di aplikasi perpustakaan.";
  if (token) {
    let linked: boolean;
    try {
      linked = await linkTelegram(token, msg.chat.id);
    } catch (e) {
      console.error("Taut Telegram gagal:", e);
      return new Response("Database error", { status: 500 }); // Telegram mencoba lagi
    }
    reply = linked
      ? "Akun berhasil dihubungkan. Pengingat peminjaman akan dikirim ke sini."
      : "Tautan tidak berlaku atau kedaluwarsa. Buat tautan baru di menu Pengaturan.";
  }
  await sendTelegram(msg.chat.id, reply);
  return Response.json({ ok: true });
}

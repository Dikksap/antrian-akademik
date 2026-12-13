import { normalizePhone } from "./phone";

export type SendResult = { ok: true } | { ok: false; error: string; retryable: boolean };

const TIMEOUT = 8_000;
const fail = (error: string, retryable = true): SendResult => ({ ok: false, error, retryable });

async function post(url: string, init: RequestInit) {
  const res = await fetch(url, { ...init, method: "POST", signal: AbortSignal.timeout(TIMEOUT) });
  const json = await res.json().catch(() => null);
  return { res, json };
}

export async function sendTelegram(chatId: number, text: string): Promise<SendResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return fail("TELEGRAM_BOT_TOKEN belum diisi", false);
  const { res, json } = await post(`https://api.telegram.org/bot${token}/sendMessage`, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  if (res.ok && json?.ok) return { ok: true };
  // 400/403: chat tidak ada atau bot diblokir; percobaan ulang tidak berguna.
  return fail(json?.description ?? `HTTP ${res.status}`, res.status >= 500 || res.status === 429);
}

async function sendFonnte(target: string, message: string): Promise<SendResult> {
  const token = process.env.FONNTE_TOKEN;
  if (!token) return fail("FONNTE_TOKEN belum diisi", false);
  const { res, json } = await post("https://api.fonnte.com/send", {
    headers: { Authorization: token },
    body: new URLSearchParams({ target, message, countryCode: "62" }),
  });
  // Fonnte dapat membalas HTTP 200 dengan status:false.
  if (res.ok && json?.status === true) return { ok: true };
  return fail(json?.reason ?? `HTTP ${res.status}`);
}

/** Cloud API resmi: pesan yang dimulai bisnis wajib memakai template yang disetujui. */
async function sendMeta(target: string, message: string): Promise<SendResult> {
  const { META_WA_TOKEN, META_WA_PHONE_NUMBER_ID, META_WA_API_VERSION } = process.env;
  if (!META_WA_TOKEN || !META_WA_PHONE_NUMBER_ID || !META_WA_API_VERSION) {
    return fail("Konfigurasi META_WA_* belum lengkap", false);
  }
  const { res, json } = await post(
    `https://graph.facebook.com/${META_WA_API_VERSION}/${META_WA_PHONE_NUMBER_ID}/messages`,
    {
      headers: { Authorization: `Bearer ${META_WA_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: target,
        type: "template",
        template: {
          name: process.env.META_WA_TEMPLATE_NAME || "info_antrian",
          language: { code: process.env.META_WA_TEMPLATE_LANG || "id" },
          // Parameter template tidak boleh mengandung baris baru.
          components: [
            { type: "body", parameters: [{ type: "text", text: message.replace(/\s+/g, " ") }] },
          ],
        },
      }),
    },
  );
  if (res.ok) return { ok: true };
  return fail(json?.error?.message ?? `HTTP ${res.status}`, res.status >= 500 || res.status === 429);
}

export async function sendWhatsApp(phone: string, message: string): Promise<SendResult> {
  const target = normalizePhone(phone);
  if (!target) return fail("Nomor WhatsApp tidak valid", false);
  switch (process.env.WHATSAPP_PROVIDER) {
    case "fonnte":
      return sendFonnte(target, message);
    case "meta":
      return sendMeta(target, message);
    case "console":
      console.log(`[WA simulasi] ${target.slice(0, 5)}***: ${message}`);
      return { ok: true };
    default:
      return fail("WHATSAPP_PROVIDER belum diatur (console | fonnte | meta)", false);
  }
}

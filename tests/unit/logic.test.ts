import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizePhone } from "../../src/lib/notifications/phone";
import { sendTelegram, sendWhatsApp } from "../../src/lib/notifications/providers";
import { renderMessage } from "../../src/lib/notifications/templates";
import { stats, toCsv } from "../../src/lib/report";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const reply = (body: unknown, status = 200) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("normalizePhone", () => {
  it.each(["081234567890", "81234567890", "+62 812-3456-7890", "6281234567890"])("%s", (n) =>
    expect(normalizePhone(n)).toBe("6281234567890"),
  );
  it.each(["", "12345", "0721123456", "08abc"])("menolak %s", (n) => expect(normalizePhone(n)).toBeNull());
});

describe("pesan", () => {
  it("memuat nomor dan loket", () => {
    const text = renderMessage("called", { name: "Ani", code: "A-007", service: "Surat", counter: "Loket 2", ahead: 0 });
    expect(text).toContain("A-007");
    expect(text).toContain("Loket 2");
  });
});

describe("penyedia", () => {
  it("Fonnte status:false dianggap gagal walau HTTP 200", async () => {
    vi.stubEnv("WHATSAPP_PROVIDER", "fonnte");
    vi.stubEnv("FONNTE_TOKEN", "t");
    vi.stubGlobal("fetch", reply({ status: false, reason: "device disconnected" }));
    await expect(sendWhatsApp("081234567890", "x")).resolves.toEqual({
      ok: false, error: "device disconnected", retryable: true,
    });
  });
  it("Telegram 403 (bot diblokir) tidak dicoba ulang", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "t");
    vi.stubGlobal("fetch", reply({ ok: false, description: "Forbidden" }, 403));
    await expect(sendTelegram(1, "x")).resolves.toMatchObject({ ok: false, retryable: false });
  });
  it("penyedia yang belum diatur tidak dilaporkan terkirim", async () => {
    vi.stubEnv("WHATSAPP_PROVIDER", "");
    await expect(sendWhatsApp("081234567890", "x")).resolves.toMatchObject({ ok: false });
  });
});

describe("laporan", () => {
  it("rerata dan median", () => expect(stats([1, "2", 9, null])).toEqual({ n: 3, mean: 4, median: 2 }));
  it("CSV aman dari formula dan koma", () =>
    expect(toCsv([{ a: "=1+1", b: "x,y" }])).toBe('a,b\r\n\'=1+1,"x,y"'));
});

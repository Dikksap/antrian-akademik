import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizePhone } from "../../src/lib/notifications/phone";
import { sendTelegram, sendWhatsApp } from "../../src/lib/notifications/providers";
import { renderMessage } from "../../src/lib/notifications/templates";
import { toCsv } from "../../src/lib/report";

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
  const p = { name: "Ani", item: "Proyektor", dueDate: "2026-12-29", position: 2 };

  it("memuat barang, tanggal kembali dalam bahasa Indonesia, dan nama sekolah", () => {
    const text = renderMessage("due_soon", p);
    expect(text).toContain("Halo Ani,");
    expect(text).toContain("Proyektor");
    expect(text).toContain("Selasa, 29 Desember 2026");
    expect(text).toContain("Perpustakaan SDN 02 Sukaagung Barat");
  });

  it("pesan antri menyebut nomor urut", () => {
    expect(renderMessage("queued", p)).toContain("urutan ke-2");
  });

  it("pesan pengembalian menyatakan sudah dikembalikan", () => {
    expect(renderMessage("returned", p)).toContain("sudah dikembalikan");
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
  it("CSV aman dari formula dan koma", () =>
    expect(toCsv([{ a: "=1+1", b: "x,y" }])).toBe('a,b\r\n\'=1+1,"x,y"'));
});

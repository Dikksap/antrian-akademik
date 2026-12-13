import { SubmitButton } from "@/components/submit-button";
import { connectTelegram, disconnectTelegram, saveSettings } from "@/app/actions";
import { LiveRefresh } from "@/components/live-refresh";
import { Flash, Nav, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function Pengaturan({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole();
  return (
    <>
      <LiveRefresh />
      <Nav profile={profile} />
      <Flash params={await searchParams} />
      <h1>Pengaturan Notifikasi</h1>
      <form action={saveSettings} className="card max-w-md space-y-3">
        <label className="block text-sm">Nama lengkap<input name="full_name" defaultValue={profile.full_name} required /></label>
        <label className="block text-sm">Nomor WhatsApp<input name="phone" defaultValue={profile.phone ?? ""} inputMode="tel" /></label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="notify_whatsapp" defaultChecked={profile.notify_whatsapp} /> Kirim lewat WhatsApp
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="notify_telegram" defaultChecked={profile.notify_telegram} /> Kirim lewat Telegram
        </label>
        <SubmitButton className="btn">Simpan</SubmitButton>
      </form>

      <h2>Telegram</h2>
      {profile.telegram_chat_id ? (
        <form action={disconnectTelegram} className="card max-w-md">
          <p className="mb-3 text-sm">Akun Telegram sudah terhubung.</p>
          <SubmitButton className="btn-alt">Putuskan</SubmitButton>
        </form>
      ) : (
        <form action={connectTelegram} className="card max-w-md">
          <p className="mb-3 text-sm">
            Tekan tombol berikut, lalu tekan <b>Start</b> pada bot. Tautan berlaku 10 menit.
          </p>
          <SubmitButton className="btn">Hubungkan Telegram</SubmitButton>
        </form>
      )}
    </>
  );
}

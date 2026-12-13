import { SubmitButton } from "@/components/submit-button";
import { connectTelegram, disconnectTelegram, saveSettings } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { LiveRefresh } from "@/components/live-refresh";
import { Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function Pengaturan({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole();
  const telegramConnected = Boolean(profile.telegramChatId);

  return (
    <AppShell profile={profile}>
      <LiveRefresh />
      <Flash params={await searchParams} />
      <PageHeader
        title="Pengaturan notifikasi"
        description="Atur data kontak dan kanal pemberitahuan antrian Anda."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <form action={saveSettings} className="card space-y-5 p-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Profil dan kontak</h2>
            <p className="mt-1 text-xs text-slate-500">Nama dan nomor ini dipakai pada pesan notifikasi antrian.</p>
          </div>

          <label className="field">
            <span className="label">Nama lengkap</span>
            <input name="full_name" defaultValue={profile.name} required autoComplete="name" />
          </label>

          <label className="field">
            <span className="label">Nomor WhatsApp</span>
            <input name="phone" defaultValue={profile.phone ?? ""} inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" />
            <span className="hint">Kosongkan bila tidak ingin menerima pesan WhatsApp.</span>
          </label>

          <fieldset className="space-y-2">
            <legend className="label">Kanal notifikasi</legend>
            <label className="checkbox-row">
              <input type="checkbox" name="notify_whatsapp" defaultChecked={profile.notifyWhatsapp} className="mt-0.5" />
              <span>
                <span className="block text-sm font-medium text-slate-800">WhatsApp</span>
                <span className="block text-xs text-slate-500">Pesan singkat saat nomor dipanggil.</span>
              </span>
            </label>
            <label className="checkbox-row">
              <input type="checkbox" name="notify_telegram" defaultChecked={profile.notifyTelegram} className="mt-0.5" />
              <span>
                <span className="block text-sm font-medium text-slate-800">Telegram</span>
                <span className="block text-xs text-slate-500">Perlu menghubungkan akun Telegram terlebih dahulu.</span>
              </span>
            </label>
          </fieldset>

          <SubmitButton className="btn">Simpan perubahan</SubmitButton>
        </form>

        <section className="card flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Telegram</h2>
              <p className="mt-1 text-xs text-slate-500">Hubungkan akun untuk menerima notifikasi lewat bot.</p>
            </div>
            <span
              className={`badge ${telegramConnected ? "badge-done" : "badge-skipped"}`}
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />
              {telegramConnected ? "Terhubung" : "Belum terhubung"}
            </span>
          </div>

          <div className="mt-5 flex-1 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            {telegramConnected ? (
              <p>Akun Telegram Anda sudah terhubung. Notifikasi akan dikirim ke chat pribadi.</p>
            ) : (
              <ol className="list-inside list-decimal space-y-1.5 text-sm">
                <li>Tekan tombol hubungkan di bawah.</li>
                <li>Bot akan membuka Telegram.</li>
                <li>Tekan <b>Start</b> pada bot. Tautan berlaku 10 menit.</li>
              </ol>
            )}
          </div>

          <div className="mt-5">
            {telegramConnected ? (
              <form action={disconnectTelegram}>
                <SubmitButton className="btn-danger">Putuskan Telegram</SubmitButton>
              </form>
            ) : (
              <form action={connectTelegram}>
                <SubmitButton className="btn">Hubungkan Telegram</SubmitButton>
              </form>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

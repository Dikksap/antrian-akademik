import { SubmitButton } from "@/components/submit-button";
import { connectTelegram, disconnectTelegram, saveSettings } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { ClassSelect } from "@/components/class-select";
import { Icon } from "@/components/icons";
import { LiveRefresh } from "@/components/live-refresh";
import { Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Pengaturan({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole("siswa");
  const classes = await db.class.findMany({ orderBy: { name: "asc" } });
  const telegramConnected = Boolean(profile.telegramChatId);

  return (
    <AppShell profile={profile}>
      <LiveRefresh />
      <Flash params={await searchParams} />
      <PageHeader
        title="Pengaturan notifikasi"
        description="Atur data kontak dan kanal pengingat peminjaman."
      />

      <div className="grid max-w-5xl gap-5 lg:grid-cols-2">
        <form action={saveSettings} className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200">
              <Icon name="account" className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">Profil dan kontak</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                Nama dan nomor ini dipakai pada pesan pengingat.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <label className="field">
              <span className="label">Nama lengkap</span>
              <input name="full_name" defaultValue={profile.name} required autoComplete="name" />
            </label>

            <label className="field">
              <span className="label">Kelas</span>
              <ClassSelect classes={classes} defaultValue={profile.kelas} />
            </label>

            <label className="field">
              <span className="label">Nomor WhatsApp</span>
              <input
                name="phone"
                defaultValue={profile.phone ?? ""}
                inputMode="tel"
                autoComplete="tel"
                placeholder="08xxxxxxxxxx"
              />
              <span className="hint">Kosongkan bila tidak ingin menerima pesan WhatsApp.</span>
            </label>

            <fieldset className="space-y-2">
              <legend className="label">Kanal notifikasi</legend>
              <label className="checkbox-row">
                <input type="checkbox" name="notify_whatsapp" defaultChecked={profile.notifyWhatsapp} className="mt-0.5" />
                <span>
                  <span className="block text-sm font-medium text-slate-800">WhatsApp</span>
                  <span className="block text-xs text-slate-500">
                    Pesan singkat tentang giliran dan batas pengembalian.
                  </span>
                </span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" name="notify_telegram" defaultChecked={profile.notifyTelegram} className="mt-0.5" />
                <span>
                  <span className="block text-sm font-medium text-slate-800">Telegram</span>
                  <span className="block text-xs text-slate-500">
                    Perlu menghubungkan akun Telegram terlebih dahulu.
                  </span>
                </span>
              </label>
            </fieldset>
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <SubmitButton className="btn">Simpan perubahan</SubmitButton>
          </div>
        </form>

        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200">
                <Icon name="notifications" className="size-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">Telegram</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  Hubungkan akun untuk menerima notifikasi lewat bot.
                </p>
              </div>
            </div>
            <span className={`badge shrink-0 ${telegramConnected ? "badge-returned" : "badge-muted"}`}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />
              {telegramConnected ? "Terhubung" : "Belum terhubung"}
            </span>
          </div>

          <div className="mt-5 flex-1 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-sm text-slate-600">
            {telegramConnected ? (
              <div className="flex items-start gap-2.5">
                <Icon name="check" className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <p className="leading-relaxed">
                  Akun Telegram Anda sudah terhubung. Notifikasi akan dikirim ke chat pribadi.
                </p>
              </div>
            ) : (
              <ol className="list-inside list-decimal space-y-1.5 text-sm leading-relaxed">
                <li>Tekan tombol hubungkan di bawah.</li>
                <li>Bot akan membuka Telegram.</li>
                <li>
                  Tekan <b>Start</b> pada bot. Tautan berlaku 10 menit.
                </li>
              </ol>
            )}
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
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

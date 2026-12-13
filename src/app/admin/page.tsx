import { SubmitButton } from "@/components/submit-button";
import { saveCounter, saveQueueSettings, saveService, setRole } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { timeText } from "@/lib/queue/common";
import { db } from "@/lib/db";
import type { Service } from "@/generated/prisma/client";
import type { ReactNode } from "react";

const ROLE_OPTIONS = ["petugas", "admin", "mahasiswa"];

const NOTIFY_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Menunggu", tone: "badge-waiting" },
  sent: { label: "Terkirim", tone: "badge-done" },
  failed: { label: "Gagal", tone: "badge-cancelled" },
};

const NOTIFY_EVENT: Record<string, string> = {
  created: "Nomor dibuat",
  near: "Giliran dekat",
  called: "Dipanggil",
  skipped: "Dilewati",
  done: "Selesai",
};

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
};

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function ServiceForm({ service }: { service?: Service }) {
  return (
    <form
      action={saveService}
      className={`grid items-center gap-2 rounded-xl border p-3 sm:grid-cols-[5rem_1fr_6rem_6rem_5rem_auto] ${
        service ? "border-slate-200 bg-white" : "border-dashed border-brand-200 bg-brand-50/40"
      }`}
    >
      <input type="hidden" name="id" value={service?.id ?? ""} />
      <input
        name="code"
        defaultValue={service?.code}
        placeholder="Kode"
        aria-label="Kode layanan"
        required
        maxLength={3}
        className="uppercase"
      />
      <input
        name="name"
        defaultValue={service?.name}
        placeholder="Nama layanan baru"
        aria-label="Nama layanan"
        required
      />
      <input
        name="avg_minutes"
        type="number"
        min={1}
        max={240}
        defaultValue={service?.avgMinutes ?? 10}
        aria-label="Rata-rata menit per layanan"
        title="Rata-rata menit"
      />
      <input
        name="daily_quota"
        type="number"
        min={1}
        defaultValue={service?.dailyQuota ?? ""}
        placeholder="Kuota"
        aria-label="Kuota harian"
      />
      <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <input type="checkbox" name="is_active" defaultChecked={service?.isActive ?? true} />
        Aktif
      </label>
      <SubmitButton className={service ? "btn-alt" : "btn"}>{service ? "Simpan" : "Tambah"}</SubmitButton>
    </form>
  );
}

export default async function Admin({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole("admin");
  const [services, counters, cfg, log] = await Promise.all([
    db.service.findMany({ orderBy: { code: "asc" } }),
    db.counter.findMany({ orderBy: { id: "asc" } }),
    db.setting.findUnique({ where: { id: 1 } }),
    db.notification.findMany({ orderBy: { id: "desc" }, take: 20 }),
  ]);
  const clock = (value?: Date | null) => (value ? timeText(value).slice(0, 5) : "");

  return (
    <AppShell profile={profile}>
      <Flash params={await searchParams} />
      <PageHeader
        title="Admin"
        description="Kelola layanan, loket, aturan antrian, peran pengguna, dan riwayat notifikasi."
      />

      <div className="space-y-6">
        <Section title="Layanan" description="Kode dipakai sebagai awalan nomor antrian, misalnya A-001.">
          <div className="hidden gap-2 px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:grid sm:grid-cols-[5rem_1fr_6rem_6rem_5rem_auto]">
            <span>Kode</span>
            <span>Nama layanan</span>
            <span>Menit</span>
            <span>Kuota</span>
            <span>Aktif</span>
            <span />
          </div>
          <div className="space-y-2">
            {services.map((service) => (
              <ServiceForm key={service.id} service={service} />
            ))}
            <ServiceForm />
          </div>
        </Section>

        <Section title="Loket" description="Loket aktif dapat dipilih petugas saat memanggil antrian.">
          <div className="space-y-2">
            {[...counters, null].map((counter) => (
              <form
                key={counter?.id ?? "new"}
                action={saveCounter}
                className={`grid items-center gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_5rem_auto] ${
                  counter ? "border-slate-200 bg-white" : "border-dashed border-brand-200 bg-brand-50/40"
                }`}
              >
                <input type="hidden" name="id" value={counter?.id ?? ""} />
                <input
                  name="name"
                  defaultValue={counter?.name}
                  placeholder="Nama loket baru"
                  aria-label="Nama loket"
                  required
                />
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <input type="checkbox" name="is_active" defaultChecked={counter?.isActive ?? true} />
                  Aktif
                </label>
                <SubmitButton className={counter ? "btn-alt" : "btn"}>
                  {counter ? "Simpan" : "Tambah"}
                </SubmitButton>
              </form>
            ))}
          </div>
        </Section>

        <Section title="Aturan antrian" description="Jam layanan memakai WIB dan berlaku untuk seluruh layanan.">
          <form action={saveQueueSettings} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <label className="field">
              <span className="label">Notifikasi &quot;sudah dekat&quot;</span>
              <input
                name="near_threshold"
                type="number"
                min={1}
                max={20}
                defaultValue={cfg?.nearThreshold}
                aria-label="Jumlah antrian terdepan untuk notifikasi"
              />
              <span className="hint">Dikirim saat sisa antrian ≤ N.</span>
            </label>
            <label className="field">
              <span className="label">Buka (WIB)</span>
              <input name="open_time" type="time" defaultValue={clock(cfg?.openTime)} />
            </label>
            <label className="field">
              <span className="label">Tutup (WIB)</span>
              <input name="close_time" type="time" defaultValue={clock(cfg?.closeTime)} />
            </label>
            <SubmitButton className="btn">Simpan</SubmitButton>
          </form>
        </Section>

        <Section title="Peran pengguna" description="Cari pengguna lewat NIM atau email, lalu ubah perannya.">
          <form action={setRole} className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
            <label className="field">
              <span className="label">NIM atau email</span>
              <input name="user" placeholder="cth. 20210001 atau nama@umpri.ac.id" required />
            </label>
            <label className="field">
              <span className="label">Peran</span>
              <select name="role" defaultValue="petugas">
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>
            <SubmitButton className="btn">Ubah peran</SubmitButton>
          </form>
        </Section>

        <Section title="20 notifikasi terakhir" description="Status pengiriman pesan ke WhatsApp/Telegram.">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Kanal</th>
                  <th>Peristiwa</th>
                  <th>Status</th>
                  <th>Percobaan</th>
                  <th>Galat terakhir</th>
                </tr>
              </thead>
              <tbody>
                {log.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Belum ada notifikasi.
                    </td>
                  </tr>
                )}
                {log.map((row) => {
                  const status = NOTIFY_STATUS[row.status] ?? { label: row.status, tone: "badge-skipped" };
                  return (
                    <tr key={row.id}>
                      <td className="text-xs font-medium text-slate-600">
                        {CHANNEL_LABEL[row.channel] ?? row.channel}
                      </td>
                      <td className="text-xs">{NOTIFY_EVENT[row.event] ?? row.event}</td>
                      <td>
                        <span className={`badge ${status.tone}`}>{status.label}</span>
                      </td>
                      <td className="num text-xs text-slate-500">{row.attempts}</td>
                      <td className="max-w-[14rem] truncate text-xs text-slate-500" title={row.lastError ?? undefined}>
                        {row.lastError ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </AppShell>
  );
}

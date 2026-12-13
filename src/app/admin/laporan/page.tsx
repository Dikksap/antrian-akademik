import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard, StatusBadge, Table, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { userMessage } from "@/lib/queue/common";
import { reportTickets } from "@/lib/queue/tickets";
import { dateRange, stats, type ReportRow } from "@/lib/report";

const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(1));

export default async function Laporan({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole("petugas", "admin");
  const params = await searchParams;
  const { from, to } = dateRange(params.dari, params.sampai);
  let rows: ReportRow[] = [];
  let error: string | null = null;
  try {
    rows = await reportTickets(profile.id, from, to);
  } catch (e) {
    error = userMessage(e);
  }
  const services = [...new Set(rows.map((row) => row.service_name))];
  const wait = stats(rows.map((row) => row.wait_minutes));
  const service = stats(rows.map((row) => row.service_minutes));
  const done = rows.filter((row) => row.status === "done").length;

  return (
    <AppShell profile={profile}>
      <PageHeader
        title="Laporan pelayanan"
        description="Rekap waktu tunggu dan lama pelayanan pada rentang tanggal yang dipilih."
      />

      <Form action="/admin/laporan" className="card grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <label className="field">
          <span className="label">Dari tanggal</span>
          <input type="date" name="dari" defaultValue={from} aria-label="Dari tanggal" />
        </label>
        <label className="field">
          <span className="label">Sampai tanggal</span>
          <input type="date" name="sampai" defaultValue={to} aria-label="Sampai tanggal" />
        </label>
        <SubmitButton className="btn">Tampilkan</SubmitButton>
        <a className="btn-alt" href={`/admin/laporan/csv?dari=${from}&sampai=${to}`}>
          Unduh CSV
        </a>
      </Form>

      {error && (
        <p role="alert" className="flash flash-error mt-4">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total tiket" value={rows.length} hint={`${from} – ${to}`} />
        <StatCard
          label="Selesai"
          value={done}
          tone="emerald"
          hint={rows.length ? `${Math.round((done / rows.length) * 100)}% dari total tiket` : "belum ada data"}
        />
        <StatCard label="Rerata tunggu" value={fmt(wait.mean)} tone="brand" hint="menit" />
        <StatCard label="Rerata layanan" value={fmt(service.mean)} hint="menit" />
      </div>

      <section className="mt-8">
        <h2 className="section-title">Ringkasan per layanan (menit)</h2>
        <Table
          head={
            <tr>
              <th>Layanan</th>
              <th>Tiket</th>
              <th>Selesai</th>
              <th>Tunggu (rerata)</th>
              <th>Tunggu (median)</th>
              <th>Layanan (rerata)</th>
            </tr>
          }
        >
          {services.length === 0 && (
            <tr>
              <td colSpan={6} className="py-8 text-center text-slate-400">
                Tidak ada data pada rentang ini.
              </td>
            </tr>
          )}
          {services.map((name) => {
            const serviceRows = rows.filter((row) => row.service_name === name);
            const serviceWait = stats(serviceRows.map((row) => row.wait_minutes));
            return (
              <tr key={name}>
                <td className="font-medium text-slate-900">{name}</td>
                <td className="num">{serviceRows.length}</td>
                <td className="num">{serviceRows.filter((row) => row.status === "done").length}</td>
                <td className="num">{fmt(serviceWait.mean)}</td>
                <td className="num">{fmt(serviceWait.median)}</td>
                <td className="num">{fmt(stats(serviceRows.map((row) => row.service_minutes)).mean)}</td>
              </tr>
            );
          })}
        </Table>
      </section>

      <section className="mt-8">
        <h2 className="section-title">
          Rincian tiket
          <span className="text-[11px] font-normal normal-case tracking-normal text-slate-500">
            {rows.length > 200 ? `200 dari ${rows.length} tiket` : `${rows.length} tiket`}
          </span>
        </h2>
        <Table
          head={
            <tr>
              <th>Tanggal</th>
              <th>Nomor</th>
              <th>Status</th>
              <th>Tunggu (menit)</th>
              <th>Layanan (menit)</th>
            </tr>
          }
        >
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="py-8 text-center text-slate-400">
                Tidak ada tiket pada rentang ini.
              </td>
            </tr>
          )}
          {rows.slice(0, 200).map((row) => (
            <tr key={`${row.service_date}-${row.code}`}>
              <td className="num text-xs text-slate-500">{row.service_date}</td>
              <td className="num font-semibold text-slate-900">{row.code}</td>
              <td>
                <StatusBadge status={row.status} />
              </td>
              <td className="num">{row.wait_minutes ?? "—"}</td>
              <td className="num">{row.service_minutes ?? "—"}</td>
            </tr>
          ))}
        </Table>
        {rows.length > 200 && (
          <p className="mt-2 text-xs text-slate-500">
            Menampilkan 200 baris pertama. Unduh CSV untuk data lengkap.
          </p>
        )}
      </section>
    </AppShell>
  );
}

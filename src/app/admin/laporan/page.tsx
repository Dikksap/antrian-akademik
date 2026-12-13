import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import { Nav, STATUS_LABEL, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { dateRange, stats, type ReportRow } from "@/lib/report";

const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(1));

export default async function Laporan({ searchParams }: { searchParams: Search }) {
  const { supabase, profile } = await requireRole("petugas", "admin");
  const params = await searchParams;
  const { from, to } = dateRange(params.dari, params.sampai);
  const { data, error } = await supabase.rpc("report_tickets", { p_from: from, p_to: to });
  const rows = (data ?? []) as ReportRow[];
  const services = [...new Set(rows.map((r) => r.service_name))];

  return (
    <>
      <Nav profile={profile} />
      <h1>Laporan Pelayanan</h1>
      <Form action="/admin/laporan" className="card grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
        <input type="date" name="dari" defaultValue={from} aria-label="Dari tanggal" />
        <input type="date" name="sampai" defaultValue={to} aria-label="Sampai tanggal" />
        <SubmitButton className="btn">Tampilkan</SubmitButton>
        <a className="btn-alt text-center" href={`/admin/laporan/csv?dari=${from}&sampai=${to}`}>Unduh CSV</a>
      </Form>
      {error && <p role="alert" className="flash mt-3 bg-red-50 text-red-800">{error.message}</p>}
      {rows.length >= 1000 && <p className="flash mt-3 bg-amber-50">Hasil dibatasi 1000 baris; persempit rentang tanggal.</p>}

      <h2>Ringkasan per layanan (menit)</h2>
      <table className="w-full text-sm">
        <thead><tr><th>Layanan</th><th>Tiket</th><th>Selesai</th><th>Tunggu (rerata)</th><th>Tunggu (median)</th><th>Layanan (rerata)</th></tr></thead>
        <tbody>
          {services.map((name) => {
            const r = rows.filter((x) => x.service_name === name);
            const wait = stats(r.map((x) => x.wait_minutes));
            return (
              <tr key={name}>
                <td>{name}</td><td>{r.length}</td>
                <td>{r.filter((x) => x.status === "done").length}</td>
                <td>{fmt(wait.mean)}</td><td>{fmt(wait.median)}</td>
                <td>{fmt(stats(r.map((x) => x.service_minutes)).mean)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Rincian</h2>
      <table className="w-full text-sm">
        <thead><tr><th>Tanggal</th><th>Nomor</th><th>Status</th><th>Tunggu</th><th>Layanan</th></tr></thead>
        <tbody>
          {rows.slice(0, 200).map((r) => (
            <tr key={`${r.service_date}-${r.code}`}>
              <td>{r.service_date}</td><td>{r.code}</td><td>{STATUS_LABEL[r.status]}</td>
              <td>{r.wait_minutes ?? "—"}</td><td>{r.service_minutes ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

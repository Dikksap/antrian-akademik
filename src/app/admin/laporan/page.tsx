import Form from "next/form";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, PageHeader, StatCard, StatusBadge, Table, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { addDays, todayWib, userMessage } from "@/lib/loans/common";
import { reportLoans } from "@/lib/loans/loans";
import { dateRange, type ReportRow } from "@/lib/report";

export default async function Laporan({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole("admin");
  const params = await searchParams;
  const { from, to } = dateRange(params.dari, params.sampai);
  let rows: ReportRow[] = [];
  let error: string | null = null;
  try {
    rows = await reportLoans(profile.id, from, to);
  } catch (e) {
    error = userMessage(e);
  }
  const borrowed = rows.filter((row) => row.borrowed_date).length;
  const returned = rows.filter((row) => row.status === "returned").length;
  const late = rows.filter((row) => (row.days_late ?? 0) > 0).length;

  const today = todayWib();
  const presets = [
    { label: "Hari ini", from: today, to: today },
    { label: "7 hari", from: addDays(today, -6), to: today },
    { label: "30 hari", from: addDays(today, -29), to: today },
    { label: "Bulan ini", from: `${today.slice(0, 8)}01`, to: today },
  ];

  return (
    <>
      <PageHeader title="Laporan peminjaman" description="Riwayat permintaan pinjam pada rentang tanggal yang dipilih." />

      <Form action="/admin/laporan" className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <label className="field">
              <span className="label">Dari tanggal</span>
              <input type="date" name="dari" defaultValue={from} />
            </label>
            <label className="field">
              <span className="label">Sampai tanggal</span>
              <input type="date" name="sampai" defaultValue={to} />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <SubmitButton className="btn">
              <Icon name="report" className="size-4" />
              Tampilkan
            </SubmitButton>
            <a className="btn-alt" href={`/admin/laporan/csv?dari=${from}&sampai=${to}`}>
              <Icon name="download" className="size-4" />
              Unduh CSV
            </a>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="mr-1 text-xs font-medium text-slate-500">Rentang cepat:</span>
          {presets.map((preset) => {
            const active = from === preset.from && to === preset.to;
            return (
              <Link
                key={preset.label}
                href={`/admin/laporan?dari=${preset.from}&sampai=${preset.to}`}
                className={
                  active
                    ? "btn-sm inline-flex items-center justify-center bg-brand-50 font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
                    : "btn-ghost btn-sm"
                }
              >
                {preset.label}
              </Link>
            );
          })}
        </div>
      </Form>

      {error && (
        <p role="alert" className="flash flash-error mt-4">
          {error}
        </p>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Permintaan"
          value={rows.length}
          hint={`${from} – ${to}`}
          icon={<Icon name="inbox" className="size-5" />}
        />
        <StatCard
          label="Dipinjamkan"
          value={borrowed}
          tone="brand"
          icon={<Icon name="package" className="size-5" />}
        />
        <StatCard
          label="Sudah dikembalikan"
          value={returned}
          tone="emerald"
          icon={<Icon name="check" className="size-5" />}
        />
        <StatCard
          label="Terlambat"
          value={late}
          tone="rose"
          icon={<Icon name="alert" className="size-5" />}
        />
      </div>

      <section className="mt-8">
        <h2 className="section-title">
          Rincian
          <span className="text-[11px] font-normal text-slate-500">
            {rows.length > 200 ? `200 dari ${rows.length}` : `${rows.length} baris`}
          </span>
        </h2>
        {rows.length === 0 ? (
          <EmptyState
            icon="report"
            title="Tidak ada data pada rentang ini"
            description="Ubah rentang tanggal atau pilih salah satu rentang cepat di atas."
          />
        ) : (
          <>
            <Table
              head={
                <tr>
                  <th>Diminta</th>
                  <th>Barang</th>
                  <th>Murid</th>
                  <th>Status</th>
                  <th>Batas</th>
                  <th>Kembali</th>
                  <th>Terlambat (hari)</th>
                </tr>
              }
            >
              {rows.slice(0, 200).map((row, i) => (
                <tr key={i}>
                  <td className="num text-xs text-slate-500">{row.requested_date}</td>
                  <td>
                    <span className="font-medium text-slate-900">{row.item_name}</span>
                    <span className="num block text-[11px] text-slate-500">{row.item_code}</span>
                  </td>
                  <td>
                    {row.borrower} {row.kelas && `(${row.kelas})`}
                  </td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="num text-xs">{row.due_date ?? "—"}</td>
                  <td className="num text-xs">{row.returned_date ?? "—"}</td>
                  <td className="num">{row.days_late ?? "—"}</td>
                </tr>
              ))}
            </Table>
            {rows.length > 200 && (
              <p className="mt-2 text-xs text-slate-500">Menampilkan 200 baris pertama. Unduh CSV untuk data lengkap.</p>
            )}
          </>
        )}
      </section>
    </>
  );
}

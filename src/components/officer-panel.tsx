"use client";

import type { ReactNode } from "react";
import { handOver, receiveBack } from "@/app/actions";
import { Icon, type IconName } from "@/components/icons";
import { ListSkeleton } from "@/components/skeleton";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, StatusBadge, Table } from "@/components/ui";
import type { OfficerBoard, OfficerLoan } from "@/lib/loans/loans";
import { useLive } from "@/lib/use-live";

function shortDate(day: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

function List({
  title,
  empty,
  rows,
  last,
  cell,
  icon,
  tone,
  emptyIcon,
}: {
  title: string;
  empty: string;
  rows: OfficerLoan[];
  last: string;
  cell: (loan: OfficerLoan) => ReactNode;
  icon: IconName;
  tone: string;
  emptyIcon: IconName;
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className={`grid size-8 place-items-center rounded-lg ring-1 ring-inset ${tone}`}>
            <Icon name={icon} className="size-4" />
          </span>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">{title}</h2>
          <span className="num badge badge-muted">{rows.length}</span>
        </div>
        <span className="hidden items-center gap-1.5 text-xs text-slate-500 sm:inline-flex">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
          Diperbarui otomatis
        </span>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={emptyIcon} title={empty} description="Daftar diperbarui otomatis." />
      ) : (
        <Table
          head={
            <tr>
              <th>Barang</th>
              <th>Murid</th>
              <th>{last}</th>
            </tr>
          }
        >
          {rows.map((loan) => (
            <tr key={loan.id} className={loan.overdue ? "bg-rose-50/40" : undefined}>
              <td>
                <span className="block font-medium text-slate-900">{loan.item_name}</span>
                <span className="num text-[11px] text-slate-500">{loan.item_code}</span>
              </td>
              <td>
                <span className="block">{loan.name}</span>
                <span className="num text-[11px] text-slate-500">
                  {loan.kelas ?? "—"} · {loan.nisn ?? "tanpa NISN"}
                </span>
              </td>
              <td>{cell(loan)}</td>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}

export function OfficerPanel({ renderedAt }: { renderedAt: string }) {
  const { data, failed } = useLive<OfficerBoard>("/api/loans/officer", renderedAt);

  if (failed && !data) return <p role="alert" className="flash flash-error">Data peminjaman tidak dapat dimuat.</p>;
  if (!data) return <ListSkeleton />;

  return (
    <div className="space-y-8">
      <List
        title="Siap diambil"
        empty="Tidak ada yang menunggu diambil"
        rows={data.ready}
        last="Serahkan"
        icon="package"
        tone="bg-brand-50 text-brand-700 ring-brand-200"
        emptyIcon="inbox"
        cell={(loan) => (
          <form action={handOver} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="loan_id" value={loan.id} />
            <input
              type="date"
              name="due_date"
              aria-label="Tanggal kembali"
              title={`Kosong = ${loan.loan_days} hari`}
              className="!w-40 !py-1.5 text-xs"
            />
            <SubmitButton className="btn btn-sm">Serahkan</SubmitButton>
            <span className="text-[11px] text-slate-500">Kosong = {loan.loan_days} hari</span>
          </form>
        )}
      />
      <List
        title="Sedang dipinjam"
        empty="Semua barang sudah kembali"
        rows={data.borrowed}
        last="Pengembalian"
        icon="loans"
        tone="bg-sky-50 text-sky-700 ring-sky-200"
        emptyIcon="check"
        cell={(loan) => (
          <div className="flex flex-wrap items-center gap-2">
            {loan.due_date && (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <Icon name="calendar" className="size-3.5 text-slate-400" />
                {shortDate(loan.due_date)}
              </span>
            )}
            {loan.overdue && <StatusBadge status="late" />}
            <form action={receiveBack}>
              <input type="hidden" name="loan_id" value={loan.id} />
              <SubmitButton className="btn-alt btn-sm">Terima kembali</SubmitButton>
            </form>
          </div>
        )}
      />
      <List
        title="Antri"
        empty="Tidak ada antrian"
        rows={data.waiting}
        last="Status"
        icon="clock"
        tone="bg-slate-100 text-slate-600 ring-slate-200"
        emptyIcon="inbox"
        cell={() => <StatusBadge status="waiting" />}
      />
    </div>
  );
}

"use client";

import { cancelLoan } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon, type IconName } from "@/components/icons";
import { EmptyState, StatusBadge } from "@/components/ui";
import { formatShortDate } from "@/lib/notifications/templates";
import type { MyLoan } from "@/lib/loans/loans";
import { useLive } from "@/lib/use-live";

function note(loan: MyLoan) {
  if (loan.status === "waiting") return `Urutan antrian ke-${loan.position ?? "—"}`;
  if (loan.status === "ready") return "Siap diambil paling lambat besok";
  if (loan.overdue && loan.due_date) return `Terlambat, batas ${formatShortDate(loan.due_date)}`;
  if (loan.status === "borrowed" && loan.due_date) return `Kembalikan ${formatShortDate(loan.due_date)}`;
  if (loan.status === "returned" && loan.returned_date) return `Dikembalikan ${formatShortDate(loan.returned_date)}`;
  if (loan.status === "cancelled") return "Permintaan dibatalkan";
  return "—";
}

function loanIcon(loan: MyLoan): { name: IconName; className: string } {
  if (loan.overdue) return { name: "alert", className: "bg-rose-50 text-rose-600" };
  if (loan.status === "ready") return { name: "package", className: "bg-brand-50 text-brand-700" };
  if (loan.status === "waiting") return { name: "clock", className: "bg-amber-50 text-amber-600" };
  if (loan.status === "returned") return { name: "check", className: "bg-emerald-50 text-emerald-600" };
  if (loan.status === "borrowed") return { name: "calendar", className: "bg-slate-100 text-slate-600" };
  return { name: "close", className: "bg-slate-100 text-slate-400" };
}

export function MyLoans({ renderedAt }: { renderedAt: string }) {
  const { data, failed } = useLive<MyLoan[]>("/api/loans/me", renderedAt);

  if (failed && !data) return <p role="alert" className="flash flash-error">Data pinjaman tidak dapat dimuat.</p>;
  if (!data) {
    return (
      <div role="status" aria-busy="true" aria-label="Memuat pinjaman" className="card animate-pulse divide-y divide-slate-100">
        {[0, 1].map((index) => (
          <div key={index} className="flex items-center gap-3 px-4 py-3.5">
            <div className="size-9 rounded-lg bg-slate-200/60" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 rounded bg-slate-200/70" />
              <div className="h-3 w-1/2 rounded bg-slate-200/50" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (!data.length) {
    return (
      <EmptyState
        compact
        title="Belum ada pinjaman"
        description="Pilih buku atau alat di katalog di bawah."
      />
    );
  }

  const active = data.filter((loan) => loan.status === "waiting" || loan.status === "ready" || loan.status === "borrowed");
  const ready = active.filter((loan) => loan.status === "ready").length;
  const late = active.filter((loan) => loan.overdue).length;
  const history = data.length - active.length;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-2.5 text-xs">
        <span className="font-medium text-slate-700">{active.length} pinjaman aktif</span>
        {ready > 0 && <span className="font-medium text-brand-700">{ready} siap diambil</span>}
        {late > 0 && <span className="font-medium text-rose-600">{late} terlambat</span>}
        {history > 0 && <span className="ml-auto text-slate-400">{history} riwayat</span>}
      </div>

      <ul className="divide-y divide-slate-100">
        {data.map((loan) => {
          const icon = loanIcon(loan);
          const canCancel = loan.status === "waiting" || loan.status === "ready";
          return (
            <li
              key={loan.id}
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${loan.overdue ? "bg-rose-50/40" : ""}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${icon.className}`}>
                  <Icon name={icon.name} className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-slate-900">{loan.item_name}</p>
                    <StatusBadge status={loan.overdue ? "late" : loan.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {loan.category} · {note(loan)}
                  </p>
                </div>
              </div>

              {canCancel && (
                <form>
                  <input type="hidden" name="loan_id" value={loan.id} />
                  <ConfirmButton
                    className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    message={`Batalkan permintaan "${loan.item_name}"?`}
                    formAction={cancelLoan}
                  >
                    Batalkan
                  </ConfirmButton>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

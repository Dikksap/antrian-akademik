"use client";

import { cancelTicket } from "@/app/actions";
import { TicketSkeleton } from "@/components/skeleton";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, StatusBadge } from "@/components/ui";
import type { MyTicket } from "@/lib/queue/tickets";
import { useLive } from "@/lib/use-live";

const STEPS = ["waiting", "called", "serving", "done"] as const;
const STEP_LABEL = ["Menunggu", "Dipanggil", "Dilayani", "Selesai"];

function ProgressRail({ status }: { status: string }) {
  const index = STEPS.indexOf(status as (typeof STEPS)[number]);
  if (index < 0) return null;
  return (
    <ol className="mt-5 grid grid-cols-4 gap-2">
      {STEPS.map((step, i) => (
        <li key={step}>
          <div className={`h-1.5 rounded-full ${i <= index ? "bg-brand-500" : "bg-slate-200"}`} />
          <p className={`mt-1.5 text-[11px] font-medium ${i <= index ? "text-slate-700" : "text-slate-500"}`}>
            {STEP_LABEL[i]}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function MyTickets({ renderedAt }: { renderedAt: string }) {
  const { data: mine, failed } = useLive<MyTicket[]>("/api/queue/me", renderedAt);

  if (failed) return <p role="alert" className="flash flash-error">Data antrian tidak dapat dimuat.</p>;
  if (!mine) return <TicketSkeleton />;
  if (!mine.length) {
    return (
      <EmptyState
        title="Belum ada antrian hari ini"
        description="Pilih layanan di bawah untuk mengambil nomor antrian pertama Anda."
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {mine.map((ticket) => (
        <article key={ticket.id} className="card overflow-hidden p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {ticket.service_name}
              </p>
              <p className="num mt-1 text-4xl font-bold tracking-tight text-slate-900">{ticket.code}</p>
            </div>
            <StatusBadge status={ticket.status} />
          </div>

          {ticket.status === "waiting" && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Di depan Anda</p>
                <p className="num mt-0.5 text-lg font-semibold text-slate-900">{ticket.ahead} orang</p>
              </div>
              <div className="rounded-xl bg-brand-50/70 p-3">
                <p className="text-[11px] text-brand-700/70">Estimasi</p>
                <p className="num mt-0.5 text-lg font-semibold text-brand-800">±{ticket.estimate_minutes} menit</p>
              </div>
            </div>
          )}

          {ticket.counter_name && ["called", "serving"].includes(ticket.status) && (
            <p className="mt-4 rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-medium text-brand-800">
              Silakan menuju {ticket.counter_name}.
            </p>
          )}

          <ProgressRail status={ticket.status} />

          {ticket.status === "waiting" && (
            <form action={cancelTicket} className="mt-4">
              <input type="hidden" name="ticket_id" value={ticket.id} />
              <SubmitButton className="btn-ghost w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                Batalkan antrian
              </SubmitButton>
            </form>
          )}
        </article>
      ))}
    </div>
  );
}

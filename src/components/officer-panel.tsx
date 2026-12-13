"use client";

import { callNext, updateTicket } from "@/app/actions";
import { QueueSkeleton } from "@/components/skeleton";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, STATUS_LABEL, StatusBadge, Table } from "@/components/ui";
import type { OfficerQueue } from "@/lib/queue/tickets";
import { useLive } from "@/lib/use-live";

export function OfficerPanel({
  counterId,
  serviceId,
  renderedAt,
}: {
  counterId: number;
  serviceId: number;
  renderedAt: string;
}) {
  const { data, failed } = useLive<OfficerQueue>(
    `/api/queue/officer?loket=${counterId}&layanan=${serviceId}`,
    renderedAt,
  );

  if (failed) return <p role="alert" className="flash flash-error">Data antrian tidak dapat dimuat.</p>;
  if (!data) return <QueueSkeleton />;

  const { current, waiting } = data;

  const hidden = (
    <>
      <input type="hidden" name="counter_id" value={counterId || ""} />
      <input type="hidden" name="service_id" value={serviceId || ""} />
    </>
  );
  const action = (value: string, label: string, className = "btn-alt") => (
    <form action={updateTicket}>
      {hidden}
      <input type="hidden" name="ticket_id" value={current?.id ?? ""} />
      <input type="hidden" name="action" value={value} />
      <SubmitButton className={className}>{label}</SubmitButton>
    </form>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <section className="card flex flex-col p-6">
        {current ? (
          <>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Sedang ditangani</p>
            <p className="num mt-2 text-center text-6xl font-bold tracking-tight text-slate-900">{current.code}</p>
            <div className="mt-3 text-center">
              <p className="text-sm font-semibold text-slate-800">{current.name}</p>
              <p className="num mt-0.5 text-xs text-slate-500">{current.nim ?? "NIM belum diisi"}</p>
            </div>
            <div className="mt-4 flex justify-center">
              <StatusBadge status={current.status} />
            </div>

            {current.status === "called" && current.callCount >= 3 && (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-700">
                Batas pemanggilan 3 kali sudah tercapai.
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {current.status === "called" && action("start", "Mulai layani", "btn")}
              {current.status === "called" && current.callCount < 3 && action("recall", "Panggil ulang")}
              {current.status === "called" && action("skip", "Lewati", "btn-danger")}
              {current.status === "serving" && action("finish", "Selesaikan", "btn")}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 7h9M4 12h6M4 17h9" />
                <path d="m17 10.5 3 2.5-3 2.5" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">Loket kosong</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {waiting.length} antrian menunggu pada layanan ini.
              </p>
            </div>
            <form action={callNext} className="mt-2">
              {hidden}
              <SubmitButton className="btn">Panggil berikutnya</SubmitButton>
            </form>
          </div>
        )}
      </section>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Daftar tunggu</h2>
            <p className="mt-0.5 text-xs text-slate-500">Urutan pemanggilan sesuai nomor (FIFO).</p>
          </div>
          <span className="badge badge-waiting">{waiting.length} antrian</span>
        </div>

        {waiting.length === 0 ? (
          <EmptyState title="Belum ada antrian menunggu" description="Antrian baru akan muncul otomatis di sini." />
        ) : (
          <Table head={<tr><th>#</th><th>Nomor</th><th>Nama</th><th>NIM</th></tr>}>
            {waiting.map((ticket, index) => (
              <tr key={ticket.id}>
                <td className="num w-10 text-xs text-slate-500">{index + 1}</td>
                <td className="num font-semibold text-slate-900">{ticket.code}</td>
                <td>{ticket.name}</td>
                <td className="num text-xs text-slate-500">{ticket.nim ?? "—"}</td>
              </tr>
            ))}
          </Table>
        )}

        <p className="mt-3 text-[11px] text-slate-500">
          {STATUS_LABEL.called}: nomor sudah dipanggil dan menunggu di loket.
        </p>
      </section>
    </div>
  );
}

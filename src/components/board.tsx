"use client";

import type { BoardRow } from "@/lib/queue/tickets";
import { useLive } from "@/lib/use-live";

function BoardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat data antrian"
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
    >
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="h-64 animate-pulse rounded-3xl border border-white/10 bg-white/5" />
      ))}
    </div>
  );
}

export function Board() {
  const { data: rows, failed } = useLive<BoardRow[]>("/api/queue/board");

  if (failed) {
    return (
      <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-8 text-center text-lg font-medium text-rose-200">
        Data antrian tidak dapat dimuat.
      </p>
    );
  }
  if (!rows) return <BoardSkeleton />;
  if (!rows.length) {
    return (
      <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center text-lg font-medium text-white/50">
        Belum ada layanan aktif.
      </p>
    );
  }

  return (
    <div className="grid flex-1 auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {rows.map((row) => (
        <section
          key={row.service_id}
          className={`flex flex-col items-center justify-center rounded-3xl border p-6 text-center ${
            row.current_code
              ? "border-brand-400/30 bg-white/[0.06] shadow-[0_0_60px_-20px_rgba(99,102,241,0.55)]"
              : "border-white/10 bg-white/[0.03]"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">{row.service_name}</p>
          {row.current_code ? (
            <p className="num mt-3 text-7xl font-bold leading-none tracking-tight text-white sm:text-8xl">
              {row.current_code}
            </p>
          ) : (
            <p aria-hidden="true" className="mt-3 py-5 text-4xl font-bold leading-none tracking-tight text-white/25">
              —
            </p>
          )}
          <p className={`mt-3 text-lg font-semibold ${row.current_code ? "text-brand-200" : "text-white/60"}`}>
            {row.counter_name ?? "Belum ada panggilan"}
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-white/70">
            Menunggu <span className="num font-semibold text-white">{row.waiting}</span>
          </p>
        </section>
      ))}
    </div>
  );
}

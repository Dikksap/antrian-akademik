import type { Metadata } from "next";
import { Board } from "@/components/board";
import { LiveClock } from "@/components/live-clock";

export const metadata: Metadata = {
  title: "Layar Antrian · UMPRI",
};

export default function Display() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-slate-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -top-48 left-1/4 size-[40rem] rounded-full bg-brand-600/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 right-0 size-[34rem] rounded-full bg-sky-500/10 blur-3xl" />

      <header className="relative z-10 flex flex-col items-start justify-between gap-3 border-b border-white/10 px-6 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-10 sm:py-5">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h9M4 12h6M4 17h9" />
              <path d="m17 10.5 3 2.5-3 2.5" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight sm:text-base">Antrian Layanan Akademik</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/60 sm:text-[11px]">
              Universitas Muhammadiyah Pringsewu
            </p>
          </div>
        </div>
        <LiveClock />
      </header>

      <main className="relative z-10 flex flex-1 flex-col overflow-y-auto px-6 py-6 sm:px-10 sm:py-8">
        <Board />
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-6 py-4 text-[11px] text-white/60 sm:px-10">
        <span>Mohon menunggu hingga nomor Anda dipanggil.</span>
        <span>Waktu layanan 08.00–15.00 WIB</span>
      </footer>
    </div>
  );
}

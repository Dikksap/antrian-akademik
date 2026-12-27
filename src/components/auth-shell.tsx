import Link from "next/link";
import type { ReactNode } from "react";

const BENEFITS = [
  "Lihat katalog buku dan alat dari ponsel",
  "Pengingat pengembalian lewat WhatsApp atau Telegram",
  "Tahu siapa yang meminjam, sampai kapan, dan panjang antrian",
];

function BrandMark({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={
          tone === "dark"
            ? "grid size-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15"
            : "grid size-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm"
        }
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z" />
          <path d="M12 6.5v13" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className={`block text-sm font-semibold ${tone === "dark" ? "text-white" : "text-slate-900"}`}>
          Perpustakaan
        </span>
        <span className={`block text-[10px] font-semibold uppercase tracking-[0.18em] ${tone === "dark" ? "text-white/40" : "text-slate-400"}`}>
          SDN 02 Sukaagung Barat
        </span>
      </span>
    </span>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 size-[26rem] rounded-full bg-brand-600/30 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 size-[26rem] rounded-full bg-amber-400/15 blur-3xl" />

        <Link href="/" className="relative">
          <BrandMark tone="dark" />
        </Link>

        <div className="relative max-w-sm">
          <p className="text-3xl font-semibold leading-snug tracking-tight">
            Pinjam buku dan alat dengan tertib, dan ingat mengembalikannya.
          </p>
          <ul className="mt-8 space-y-3">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-sm text-white/70">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0 text-brand-300" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12.5 4.5 4.5L19 7" />
                </svg>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">SDN 02 Sukaagung Barat</p>
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 inline-flex lg:hidden">
            <BrandMark />
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{subtitle}</p>

          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

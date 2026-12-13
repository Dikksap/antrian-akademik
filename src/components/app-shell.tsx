import Link from "next/link";
import { signOut } from "@/app/actions";
import { NavLinks } from "./nav-links";
import { SubmitButton } from "./submit-button";
import type { Profile } from "@/lib/auth";

const ROLE_LABEL: Record<Profile["role"], string> = {
  mahasiswa: "Mahasiswa",
  petugas: "Petugas",
  admin: "Admin",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            <Link href="/dashboard" className="group flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm transition group-hover:bg-brand-700"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 7h9M4 12h6M4 17h9" />
                  <path d="m17 10.5 3 2.5-3 2.5" />
                </svg>
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-semibold text-slate-900">Antrian Akademik</span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">UMPRI</span>
              </span>
            </Link>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-1 sm:pr-3">
                <span className="grid size-7 place-items-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">
                  {initials(profile.name) || "M"}
                </span>
                <span className="hidden max-w-[11rem] truncate text-xs font-medium text-slate-700 sm:block">
                  {profile.name}
                </span>
                <span className="hidden rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:block">
                  {ROLE_LABEL[profile.role]}
                </span>
              </span>
              <form action={signOut}>
                <SubmitButton className="btn-ghost px-3 py-2 text-xs">Keluar</SubmitButton>
              </form>
            </div>
          </div>

          <NavLinks role={profile.role} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</main>

      <footer className="border-t border-slate-200/80 py-5 text-center text-xs text-slate-500">
        Universitas Muhammadiyah Pringsewu · Antrian Layanan Akademik
      </footer>
    </div>
  );
}

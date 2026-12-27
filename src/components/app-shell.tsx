import Link from "next/link";
import { signOut } from "@/app/actions";
import { Icon } from "./icons";
import { NavLinks } from "./nav-links";
import { SubmitButton } from "./submit-button";
import type { Profile } from "@/lib/auth";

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
          <div className="flex h-14 items-center justify-between gap-3">
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-9 place-items-center rounded-lg bg-brand-600 text-white"
                >
                  <Icon name="bookOpen" className="size-5" />
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-semibold text-slate-900">Perpustakaan</span>
                  <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400 sm:block">
                    SDN 02 Sukaagung Barat
                  </span>
                </span>
              </Link>
              <NavLinks className="hidden md:flex" />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5">
                <span className="grid size-7 place-items-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">
                  {initials(profile.name) || "S"}
                </span>
                <span className="hidden max-w-[11rem] truncate text-xs font-medium text-slate-700 sm:block">
                  {profile.name}
                </span>
              </span>
              <form action={signOut}>
                <SubmitButton className="btn-ghost btn-sm px-2.5 py-2">
                  <Icon name="logout" className="size-4" />
                  <span className="hidden sm:inline">Keluar</span>
                  <span className="sr-only sm:hidden">Keluar</span>
                </SubmitButton>
              </form>
            </div>
          </div>

          <div className="border-t border-slate-100 py-1.5 md:hidden">
            <NavLinks className="-mx-1 overflow-x-auto px-1" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>

      <footer className="border-t border-slate-200/70 py-4 text-center text-[11px] text-slate-400">
        SDN 02 Sukaagung Barat · Peminjaman Buku & Alat
      </footer>
    </div>
  );
}

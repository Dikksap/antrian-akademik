"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/actions";
import { Icon, type IconName } from "./icons";
import { SubmitButton } from "./submit-button";

type NavItem = { href: string; label: string; icon: IconName };

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Utama",
    items: [
      { href: "/admin", label: "Ringkasan", icon: "dashboard" },
      { href: "/admin/peminjaman", label: "Peminjaman", icon: "loans" },
    ],
  },
  {
    title: "Master data",
    items: [
      { href: "/admin/barang", label: "Barang", icon: "items" },
      { href: "/admin/kategori", label: "Kategori", icon: "tag" },
      { href: "/admin/kelas", label: "Kelas", icon: "classes" },
      { href: "/admin/siswa", label: "Siswa", icon: "students" },
    ],
  },
  {
    title: "Lainnya",
    items: [
      { href: "/admin/laporan", label: "Laporan", icon: "report" },
      { href: "/admin/notifikasi", label: "Notifikasi", icon: "notifications" },
      { href: "/admin/akun", label: "Akun", icon: "account" },
    ],
  },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
}

function NavContent({
  pathname,
  name,
  onNavigate,
  onClose,
}: {
  pathname: string;
  name: string;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 px-5 py-5">
        <Link href="/admin" onClick={onNavigate} className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-950/50"
          >
            <Icon name="bookOpen" className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-white">Perpustakaan</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              SDN 02 Sukaagung Barat
            </span>
          </span>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <Icon name="close" className="size-5" />
          </button>
        )}
      </div>

      <nav aria-label="Navigasi admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-brand-500/15 text-white ring-1 ring-inset ring-brand-400/20"
                        : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                    }`}
                  >
                    {active && (
                      <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-300" />
                    )}
                    <Icon
                      name={item.icon}
                      className={`size-[18px] shrink-0 ${active ? "text-brand-300" : "text-slate-500 group-hover:text-slate-300"}`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-500/20 text-xs font-semibold text-brand-200">
            {initials(name) || "A"}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium text-white">{name}</p>
            <p className="text-[11px] text-slate-400">Admin perpustakaan</p>
          </div>
          <form action={signOut}>
            <SubmitButton
              className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
              pendingLabel="…"
            >
              <Icon name="logout" className="size-4" />
              <span className="sr-only">Keluar</span>
            </SubmitButton>
          </form>
        </div>
      </div>
    </>
  );
}

export function AdminSidebar({ name }: { name: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm"
          >
            <Icon name="bookOpen" className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900">Perpustakaan</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Admin · SDN 02 Sukaagung Barat
            </span>
          </span>
        </Link>
        <button
          type="button"
          className="btn-alt btn-sm"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls="menu-admin-mobile"
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" className="size-4" />
          Menu
        </button>
      </header>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/5 bg-slate-950 bg-[radial-gradient(120%_70%_at_0%_0%,rgb(20_184_166/0.16),transparent_55%)] lg:flex">
        <NavContent pathname={pathname} name={name} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu admin">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside
            id="menu-admin-mobile"
            className="relative flex h-full w-72 max-w-[85vw] flex-col bg-slate-950 bg-[radial-gradient(120%_70%_at_0%_0%,rgb(20_184_166/0.16),transparent_55%)] shadow-2xl"
          >
            <NavContent
              pathname={pathname}
              name={name}
              onNavigate={() => setOpen(false)}
              onClose={() => setOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}

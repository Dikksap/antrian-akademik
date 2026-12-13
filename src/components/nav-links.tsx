"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string };

export function NavLinks({ role }: { role: string }) {
  const pathname = usePathname();
  const items: Item[] = [
    { href: "/dashboard", label: "Antrian Saya" },
    { href: "/pengaturan", label: "Notifikasi" },
    ...(role === "mahasiswa"
      ? []
      : [
          { href: "/petugas", label: "Petugas" },
          { href: "/admin/laporan", label: "Laporan" },
        ]),
    ...(role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <nav aria-label="Navigasi utama" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-2">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(item.href) ? "page" : undefined}
          className="nav-item"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

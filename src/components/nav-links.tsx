"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

type Item = { href: string; label: string; icon: IconName };

const ITEMS: Item[] = [
  { href: "/dashboard", label: "Katalog", icon: "items" },
  { href: "/pengaturan", label: "Pengaturan", icon: "account" },
];

export function NavLinks({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <nav aria-label="Navigasi utama" className={`flex items-center gap-1 ${className}`}>
      {ITEMS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active ? "bg-brand-50 font-semibold text-brand-700" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon name={item.icon} className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

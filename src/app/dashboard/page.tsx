import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Catalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import { MyLoans } from "@/components/my-loans";
import { Flash, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function Dashboard({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole();
  if (profile.role === "admin") redirect("/admin");
  const firstName = profile.name.split(/\s+/)[0] ?? profile.name;
  const renderedAt = new Date().toISOString();

  return (
    <AppShell profile={profile}>
      <Flash params={await searchParams} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Halo, {firstName}</h1>
          <p className="mt-1 text-sm text-slate-500">Pantau pinjamanmu dan pilih barang dari katalog.</p>
        </div>
        <Link href="/pengaturan" className="btn-alt btn-sm">
          <Icon name="notifications" className="size-4" />
          Atur notifikasi
        </Link>
      </div>

      <section>
        <h2 className="section-title">Pinjaman saya</h2>
        <MyLoans renderedAt={renderedAt} />
      </section>

      <section id="katalog" className="mt-8 scroll-mt-24">
        <h2 className="section-title">Katalog</h2>
        <Catalog renderedAt={renderedAt} />
      </section>
    </AppShell>
  );
}

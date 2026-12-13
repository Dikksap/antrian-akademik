import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { takeTicket } from "@/app/actions";
import { MyTickets } from "@/components/my-tickets";
import { AppShell } from "@/components/app-shell";
import { EmptyState, Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Dashboard({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole();
  const services = await db.service.findMany({ where: { isActive: true }, orderBy: { code: "asc" } });
  const firstName = profile.name.split(/\s+/)[0] ?? profile.name;

  return (
    <AppShell profile={profile}>
      <Flash params={await searchParams} />
      <PageHeader
        title={`Halo, ${firstName}`}
        description="Pantau nomor antrian Anda dan ambil nomor baru untuk layanan akademik hari ini."
        actions={
          <Link href="/pengaturan" className="btn-alt">
            Atur notifikasi
          </Link>
        }
      />

      <section className="mb-10">
        <h2 className="section-title">
          Antrian hari ini
          <span className="text-[11px] font-normal normal-case tracking-normal text-slate-500">
            Diperbarui otomatis setiap 5 detik
          </span>
        </h2>
        <MyTickets renderedAt={new Date().toISOString()} />
      </section>

      <section>
        <h2 className="section-title">Ambil nomor antrian</h2>
        {services.length === 0 ? (
          <EmptyState title="Belum ada layanan aktif" description="Hubungi petugas akademik untuk informasi layanan." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <form key={service.id} action={takeTicket} className="card card-hover flex flex-col gap-4 p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-sm font-semibold text-brand-700">
                    {service.code}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    ±{service.avgMinutes} menit
                  </span>
                </div>
                <p className="text-sm font-semibold leading-snug text-slate-800">{service.name}</p>
                <input type="hidden" name="service_id" value={service.id} />
                <SubmitButton className="btn mt-auto w-full">Ambil nomor</SubmitButton>
              </form>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}

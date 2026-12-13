import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import { AppShell } from "@/components/app-shell";
import { OfficerPanel } from "@/components/officer-panel";
import { Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Petugas({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole("petugas", "admin");
  const params = await searchParams;
  const [counters, services] = await Promise.all([
    db.counter.findMany({ where: { isActive: true }, orderBy: { id: "asc" } }),
    db.service.findMany({ where: { isActive: true }, orderBy: { code: "asc" } }),
  ]);
  const counterId = Number(params.loket) || counters[0]?.id;
  const serviceId = Number(params.layanan) || services[0]?.id;

  return (
    <AppShell profile={profile}>
      <Flash params={params} />
      <PageHeader
        title="Panel petugas"
        description="Panggil, layani, dan selesaikan antrian pada loket yang Anda jaga."
      />

      <Form action="/petugas" className="card mb-6 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="field">
          <span className="label">Loket</span>
          <select name="loket" defaultValue={counterId}>
            {counters.map((counter) => (
              <option key={counter.id} value={counter.id}>
                {counter.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Layanan</span>
          <select name="layanan" defaultValue={serviceId}>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.code} — {service.name}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton className="btn-alt">Terapkan</SubmitButton>
      </Form>

      <OfficerPanel counterId={counterId ?? 0} serviceId={serviceId ?? 0} renderedAt={new Date().toISOString()} />
    </AppShell>
  );
}

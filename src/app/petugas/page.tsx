import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import { callNext, updateTicket } from "@/app/actions";
import { LiveRefresh } from "@/components/live-refresh";
import { Flash, Nav, STATUS_LABEL, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateValue, todayWib } from "@/lib/queue/common";

export default async function Petugas({ searchParams }: { searchParams: Search }) {
  const { profile } = await requireRole("petugas", "admin");
  const params = await searchParams;
  const [counters, services] = await Promise.all([
    db.counter.findMany({ where: { isActive: true }, orderBy: { id: "asc" } }),
    db.service.findMany({ where: { isActive: true }, orderBy: { code: "asc" } }),
  ]);
  const counterId = Number(params.loket) || counters[0]?.id;
  const serviceId = Number(params.layanan) || services[0]?.id;

  const tickets = await db.ticket.findMany({
    where: { serviceDate: dateValue(todayWib()), status: { in: ["waiting", "called", "serving"] } },
    orderBy: { seq: "asc" },
    include: { user: { select: { name: true, nim: true } } },
  });

  const current = tickets.find((t) => t.counterId === counterId && t.status !== "waiting");
  const waiting = tickets.filter((t) => t.serviceId === serviceId && t.status === "waiting");

  const hidden = (
    <>
      <input type="hidden" name="counter_id" value={counterId ?? ""} />
      <input type="hidden" name="service_id" value={serviceId ?? ""} />
    </>
  );
  const action = (value: string, label: string, primary = false) => (
    <form action={updateTicket}>
      {hidden}
      <input type="hidden" name="ticket_id" value={current?.id ?? ""} />
      <input type="hidden" name="action" value={value} />
      <SubmitButton className={primary ? "btn" : "btn-alt"}>{label}</SubmitButton>
    </form>
  );

  return (
    <>
      <LiveRefresh />
      <Nav profile={profile} />
      <Flash params={params} />
      <h1>Panel Petugas</h1>
      <Form action="/petugas" className="card mb-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <select name="loket" defaultValue={counterId} aria-label="Loket">
          {counters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="layanan" defaultValue={serviceId} aria-label="Layanan">
          {services.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
        </select>
        <SubmitButton className="btn-alt">Pilih</SubmitButton>
      </Form>

      <div className="card text-center">
        {current ? (
          <>
            <p className="text-5xl font-bold">{current.code}</p>
            <p className="text-sm">{current.user.name} ({current.user.nim}) · {STATUS_LABEL[current.status]}</p>
            <div className="mt-4 flex justify-center gap-2">
              {current.status === "called" && action("start", "Mulai layani", true)}
              {current.status === "called" && current.callCount < 3 && action("recall", "Panggil ulang")}
              {current.status === "called" && action("skip", "Lewati")}
              {current.status === "serving" && action("finish", "Selesai", true)}
            </div>
          </>
        ) : (
          <form action={callNext}>
            {hidden}
            <p className="mb-3 text-sm text-slate-600">Loket kosong. Menunggu: {waiting.length}</p>
            <SubmitButton className="btn">Panggil berikutnya</SubmitButton>
          </form>
        )}
      </div>

      <h2>Daftar tunggu</h2>
      <table className="w-full text-sm">
        <thead><tr><th>Nomor</th><th>Nama</th><th>NIM</th></tr></thead>
        <tbody>
          {waiting.map((t) => (
            <tr key={t.id}><td className="font-mono">{t.code}</td><td>{t.user.name}</td><td>{t.user.nim}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

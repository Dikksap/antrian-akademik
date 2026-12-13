import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import { callNext, updateTicket } from "@/app/actions";
import { LiveRefresh } from "@/components/live-refresh";
import { Flash, Nav, STATUS_LABEL, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function Petugas({ searchParams }: { searchParams: Search }) {
  const { supabase, profile } = await requireRole("petugas", "admin");
  const params = await searchParams;
  const [{ data: counters }, { data: services }] = await Promise.all([
    supabase.from("counters").select("id, name").eq("is_active", true).order("id"),
    supabase.from("services").select("id, name, code").eq("is_active", true).order("code"),
  ]);
  const counterId = Number(params.loket) || counters?.[0]?.id;
  const serviceId = Number(params.layanan) || services?.[0]?.id;

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, code, status, counter_id, service_id, call_count, profiles!tickets_user_id_fkey(full_name, nim)")
    .eq("service_date", today)
    .in("status", ["waiting", "called", "serving"])
    .order("seq");

  const current = tickets?.find((t) => t.counter_id === counterId && t.status !== "waiting");
  const waiting = tickets?.filter((t) => t.service_id === serviceId && t.status === "waiting") ?? [];
  const owner = (t: { profiles: unknown }) => t.profiles as { full_name: string; nim: string | null } | null;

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
          {counters?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="layanan" defaultValue={serviceId} aria-label="Layanan">
          {services?.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
        </select>
        <SubmitButton className="btn-alt">Pilih</SubmitButton>
      </Form>

      <div className="card text-center">
        {current ? (
          <>
            <p className="text-5xl font-bold">{current.code}</p>
            <p className="text-sm">{owner(current)?.full_name} ({owner(current)?.nim}) · {STATUS_LABEL[current.status]}</p>
            <div className="mt-4 flex justify-center gap-2">
              {current.status === "called" && action("start", "Mulai layani", true)}
              {current.status === "called" && current.call_count < 3 && action("recall", "Panggil ulang")}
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
            <tr key={t.id}><td className="font-mono">{t.code}</td><td>{owner(t)?.full_name}</td><td>{owner(t)?.nim}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

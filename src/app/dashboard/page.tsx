import { SubmitButton } from "@/components/submit-button";
import { cancelTicket, takeTicket } from "@/app/actions";
import { LiveRefresh } from "@/components/live-refresh";
import { Flash, Nav, STATUS_LABEL, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

type MyTicket = {
  id: string; code: string; service_name: string; status: string;
  counter_name: string | null; ahead: number; estimate_minutes: number;
};

export default async function Dashboard({ searchParams }: { searchParams: Search }) {
  const { supabase, profile } = await requireRole();
  const [tickets, services] = await Promise.all([
    supabase.rpc("my_tickets"),
    supabase.from("services").select("id, name, code").eq("is_active", true).order("code"),
  ]);
  const mine = (tickets.data ?? []) as MyTicket[];

  return (
    <>
      <LiveRefresh />
      <Nav profile={profile} />
      <Flash params={await searchParams} />
      <h1>Halo, {profile.full_name}</h1>

      <h2>Antrian hari ini</h2>
      {!mine.length && <p className="text-sm text-slate-600">Belum ada antrian.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {mine.map((t) => (
          <article key={t.id} className="card">
            <p className="text-sm text-slate-600">{t.service_name}</p>
            <p className="text-4xl font-bold">{t.code}</p>
            <p className="mt-1 text-sm font-medium">
              {STATUS_LABEL[t.status]}
              {t.counter_name && ["called", "serving"].includes(t.status) && ` · ${t.counter_name}`}
            </p>
            {t.status === "waiting" && (
              <>
                <p className="text-sm">Di depan Anda: {t.ahead} · Perkiraan ±{t.estimate_minutes} menit</p>
                <form action={cancelTicket} className="mt-3">
                  <input type="hidden" name="ticket_id" value={t.id} />
                  <SubmitButton className="btn-alt">Batalkan</SubmitButton>
                </form>
              </>
            )}
          </article>
        ))}
      </div>

      <h2>Ambil nomor antrian</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {services.data?.map((s) => (
          <form key={s.id} action={takeTicket} className="card flex items-center justify-between gap-3">
            <span>{s.code} — {s.name}</span>
            <input type="hidden" name="service_id" value={s.id} />
            <SubmitButton className="btn">Ambil</SubmitButton>
          </form>
        ))}
      </div>
    </>
  );
}

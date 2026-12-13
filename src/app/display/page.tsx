import { LiveRefresh } from "@/components/live-refresh";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Row = { service_id: number; service_name: string; waiting: number; current_code: string | null; counter_name: string | null };

export default async function Display() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_board");
  return (
    <>
      <LiveRefresh />
      <h1 className="text-center">Antrian Layanan Akademik</h1>
      {error && <p role="alert">Data antrian tidak dapat dimuat.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {(data as Row[] | null)?.map((r) => (
          <section key={r.service_id} className="card text-center">
            <p className="font-medium">{r.service_name}</p>
            <p className="my-2 text-6xl font-bold">{r.current_code ?? "—"}</p>
            <p className="text-lg">{r.counter_name ?? "Belum ada panggilan"}</p>
            <p className="text-sm text-slate-600">Menunggu: {r.waiting}</p>
          </section>
        ))}
      </div>
    </>
  );
}

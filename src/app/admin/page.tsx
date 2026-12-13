import { SubmitButton } from "@/components/submit-button";
import { saveCounter, saveQueueSettings, saveService, setRole } from "@/app/actions";
import { Flash, Nav, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

type Service = { id: number; code: string; name: string; avg_minutes: number; daily_quota: number | null; is_active: boolean };

function ServiceForm({ s }: { s?: Service }) {
  return (
    <form action={saveService} className="card mb-2 grid gap-2 sm:grid-cols-[5rem_1fr_6rem_6rem_auto_auto]">
      <input type="hidden" name="id" value={s?.id ?? ""} />
      <input name="code" defaultValue={s?.code} placeholder="Kode" aria-label="Kode" required maxLength={3} />
      <input name="name" defaultValue={s?.name} placeholder="Nama layanan" aria-label="Nama layanan" required />
      <input name="avg_minutes" type="number" min={1} max={240} defaultValue={s?.avg_minutes ?? 10} aria-label="Rata-rata menit" title="Rata-rata menit" />
      <input name="daily_quota" type="number" min={1} defaultValue={s?.daily_quota ?? ""} placeholder="Kuota" aria-label="Kuota harian" />
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="is_active" defaultChecked={s?.is_active ?? true} />Aktif</label>
      <SubmitButton className="btn-alt">{s ? "Simpan" : "Tambah"}</SubmitButton>
    </form>
  );
}

export default async function Admin({ searchParams }: { searchParams: Search }) {
  const { supabase, profile } = await requireRole("admin");
  const [{ data: services }, { data: counters }, { data: cfg }, { data: log }] = await Promise.all([
    supabase.from("services").select("*").order("code"),
    supabase.from("counters").select("*").order("id"),
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("notifications").select("id, channel, event, status, attempts, last_error").order("id", { ascending: false }).limit(20),
  ]);

  return (
    <>
      <Nav profile={profile} />
      <Flash params={await searchParams} />
      <h1>Admin</h1>

      <h2>Layanan</h2>
      {(services as Service[] | null)?.map((s) => <ServiceForm key={s.id} s={s} />)}
      <ServiceForm />

      <h2>Loket</h2>
      {[...(counters ?? []), null].map((c) => (
        <form key={c?.id ?? "new"} action={saveCounter} className="card mb-2 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input type="hidden" name="id" value={c?.id ?? ""} />
          <input name="name" defaultValue={c?.name} placeholder="Nama loket" aria-label="Nama loket" required />
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} />Aktif</label>
          <SubmitButton className="btn-alt">{c ? "Simpan" : "Tambah"}</SubmitButton>
        </form>
      ))}

      <h2>Aturan antrian</h2>
      <form action={saveQueueSettings} className="card grid gap-2 sm:grid-cols-4">
        <label className="text-sm">Notifikasi &quot;sudah dekat&quot; untuk N terdepan<input name="near_threshold" type="number" min={1} max={20} defaultValue={cfg?.near_threshold} /></label>
        <label className="text-sm">Buka (WIB)<input name="open_time" type="time" defaultValue={cfg?.open_time ?? ""} /></label>
        <label className="text-sm">Tutup (WIB)<input name="close_time" type="time" defaultValue={cfg?.close_time ?? ""} /></label>
        <SubmitButton className="btn self-end">Simpan</SubmitButton>
      </form>

      <h2>Peran pengguna</h2>
      <form action={setRole} className="card grid gap-2 sm:grid-cols-[1fr_10rem_auto]">
        <input name="user" placeholder="NIM atau email" aria-label="NIM atau email" required />
        <select name="role" aria-label="Peran"><option value="petugas">petugas</option><option value="admin">admin</option><option value="mahasiswa">mahasiswa</option></select>
        <SubmitButton className="btn">Ubah</SubmitButton>
      </form>

      <h2>20 notifikasi terakhir</h2>
      <table className="w-full text-sm">
        <thead><tr><th>Kanal</th><th>Peristiwa</th><th>Status</th><th>Percobaan</th><th>Galat</th></tr></thead>
        <tbody>
          {log?.map((n) => (
            <tr key={n.id}><td>{n.channel}</td><td>{n.event}</td><td>{n.status}</td><td>{n.attempts}</td><td>{n.last_error}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

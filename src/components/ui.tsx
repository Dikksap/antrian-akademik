import { SubmitButton } from "./submit-button";
import Link from "next/link";
import { signOut } from "@/app/actions";
import type { Profile } from "@/lib/auth";

export type Search = Promise<Record<string, string | undefined>>;

export function Flash({ params }: { params: Record<string, string | undefined> }) {
  if (params.error) return <p role="alert" className="flash bg-red-50 text-red-800">{params.error}</p>;
  if (params.ok) return <p role="status" className="flash bg-emerald-50 text-emerald-800">{params.ok}</p>;
  return null;
}

export function Nav({ profile }: { profile: Profile }) {
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-4 border-b border-slate-200 pb-3 text-sm">
      <strong className="mr-auto">Antrian Akademik UMPRI</strong>
      <Link href="/dashboard">Antrian Saya</Link>
      <Link href="/pengaturan">Notifikasi</Link>
      {profile.role !== "mahasiswa" && <Link href="/petugas">Petugas</Link>}
      {profile.role !== "mahasiswa" && <Link href="/admin/laporan">Laporan</Link>}
      {profile.role === "admin" && <Link href="/admin">Admin</Link>}
      <form action={signOut}>
        <SubmitButton className="text-red-700">Keluar</SubmitButton>
      </form>
    </nav>
  );
}

export const STATUS_LABEL: Record<string, string> = {
  waiting: "Menunggu",
  called: "Dipanggil",
  serving: "Dilayani",
  done: "Selesai",
  skipped: "Dilewati",
  cancelled: "Dibatalkan",
};

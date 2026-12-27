import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { connection } from "next/server";
import { signUp } from "@/app/actions";
import { ClassSelect } from "@/components/class-select";
import { db } from "@/lib/db";
import { AuthShell } from "@/components/auth-shell";
import { Flash, type Search } from "@/components/ui";

export default async function Daftar({ searchParams }: { searchParams: Search }) {
  await connection(); // daftar kelas dibaca saat diminta, bukan saat build
  const classes = await db.class.findMany({ orderBy: { name: "asc" } });
  return (
    <AuthShell
      title="Daftar siswa"
      subtitle="Akun baru bisa dipakai setelah disetujui admin. Nomor WhatsApp dipakai untuk pengingat."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link className="font-medium text-brand-700 hover:underline" href="/login">
            Masuk
          </Link>
        </>
      }
    >
      <Flash params={await searchParams} />
      <form action={signUp} className="space-y-4">
        <label className="field">
          <span className="label">Nama lengkap</span>
          <input name="full_name" required autoComplete="name" placeholder="Nama lengkap" />
        </label>
        <label className="field">
          <span className="label">NISN</span>
          <input name="nisn" required inputMode="numeric" placeholder="Nomor induk siswa nasional" />
        </label>
        <label className="field">
          <span className="label">Kelas</span>
          <ClassSelect classes={classes} required />
        </label>
        <label className="field">
          <span className="label">Nomor WhatsApp</span>
          <input name="phone" required inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" />
          <span className="hint">Gunakan nomor aktif; pengingat peminjaman dikirim ke nomor ini.</span>
        </label>
        <label className="field">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" />
        </label>
        <label className="field">
          <span className="label">Kata sandi</span>
          <input name="password" type="password" minLength={8} required autoComplete="new-password" placeholder="••••••••" />
          <span className="hint">Minimal 8 karakter.</span>
        </label>

        <label className="checkbox-row">
          <input name="consent" type="checkbox" className="mt-0.5" />
          <span>
            Saya bersedia menerima pengingat melalui WhatsApp.
          </span>
        </label>

        <SubmitButton className="btn w-full">Daftar</SubmitButton>
      </form>
    </AuthShell>
  );
}

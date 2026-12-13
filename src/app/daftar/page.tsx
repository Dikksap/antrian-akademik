import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { signUp } from "@/app/actions";
import { AuthShell } from "@/components/auth-shell";
import { Flash, type Search } from "@/components/ui";

export default async function Daftar({ searchParams }: { searchParams: Search }) {
  return (
    <AuthShell
      title="Daftar mahasiswa"
      subtitle="Satu akun untuk seluruh layanan akademik. Nomor WhatsApp dipakai untuk notifikasi antrian."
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
          <input name="full_name" required autoComplete="name" placeholder="Nama sesuai KTM" />
        </label>
        <label className="field">
          <span className="label">NIM</span>
          <input name="nim" required inputMode="numeric" placeholder="Nomor induk mahasiswa" />
        </label>
        <label className="field">
          <span className="label">Nomor WhatsApp</span>
          <input name="phone" required inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" />
          <span className="hint">Gunakan nomor aktif; notifikasi antrian dikirim ke nomor ini.</span>
        </label>
        <label className="field">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="nama@umpri.ac.id" />
        </label>
        <label className="field">
          <span className="label">Kata sandi</span>
          <input name="password" type="password" minLength={8} required autoComplete="new-password" placeholder="••••••••" />
          <span className="hint">Minimal 8 karakter.</span>
        </label>

        <label className="checkbox-row">
          <input name="consent" type="checkbox" className="mt-0.5" />
          <span>
            Saya bersedia menerima notifikasi antrian melalui WhatsApp.
          </span>
        </label>

        <SubmitButton className="btn w-full">Daftar</SubmitButton>
      </form>
    </AuthShell>
  );
}

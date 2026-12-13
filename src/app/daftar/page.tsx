import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { signUp } from "@/app/actions";
import { Flash, type Search } from "@/components/ui";

export default async function Daftar({ searchParams }: { searchParams: Search }) {
  return (
    <div className="card mx-auto max-w-sm">
      <h1>Daftar Mahasiswa</h1>
      <Flash params={await searchParams} />
      <form action={signUp} className="space-y-3">
        <label className="block text-sm">Nama lengkap<input name="full_name" required /></label>
        <label className="block text-sm">NIM<input name="nim" required inputMode="numeric" /></label>
        <label className="block text-sm">Nomor WhatsApp<input name="phone" required inputMode="tel" placeholder="08xxxxxxxxxx" /></label>
        <label className="block text-sm">Email<input name="email" type="email" required /></label>
        <label className="block text-sm">Kata sandi (min. 8)<input name="password" type="password" minLength={8} required /></label>
        <label className="flex items-start gap-2 text-sm">
          <input name="consent" type="checkbox" className="mt-1" />
          Saya bersedia menerima notifikasi antrian melalui WhatsApp.
        </label>
        <SubmitButton className="btn w-full">Daftar</SubmitButton>
      </form>
      <p className="mt-3 text-sm">Sudah punya akun? <Link className="text-blue-700" href="/login">Masuk</Link></p>
    </div>
  );
}

import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { signIn } from "@/app/actions";
import { AuthShell } from "@/components/auth-shell";
import { Flash, type Search } from "@/components/ui";

export default async function Login({ searchParams }: { searchParams: Search }) {
  return (
    <AuthShell
      title="Masuk"
      subtitle="Gunakan akun yang terdaftar untuk mengambil nomor antrian dan memantau giliran."
      footer={
        <>
          Belum punya akun?{" "}
          <Link className="font-medium text-brand-700 hover:underline" href="/daftar">
            Daftar sebagai mahasiswa
          </Link>
        </>
      }
    >
      <Flash params={await searchParams} />
      <form action={signIn} className="space-y-4">
        <label className="field">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="nama@umpri.ac.id" />
        </label>
        <label className="field">
          <span className="label">Kata sandi</span>
          <input name="password" type="password" required autoComplete="current-password" placeholder="••••••••" />
        </label>
        <SubmitButton className="btn w-full">Masuk</SubmitButton>
      </form>
    </AuthShell>
  );
}

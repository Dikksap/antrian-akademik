import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { signIn } from "@/app/actions";
import { Flash, type Search } from "@/components/ui";

export default async function Login({ searchParams }: { searchParams: Search }) {
  return (
    <div className="card mx-auto max-w-sm">
      <h1>Masuk</h1>
      <Flash params={await searchParams} />
      <form action={signIn} className="space-y-3">
        <label className="block text-sm">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="block text-sm">Kata sandi<input name="password" type="password" required autoComplete="current-password" /></label>
        <SubmitButton className="btn w-full">Masuk</SubmitButton>
      </form>
      <p className="mt-3 text-sm">Belum punya akun? <Link className="text-blue-700" href="/daftar">Daftar</Link></p>
    </div>
  );
}

import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { AuthShell } from "@/components/auth-shell";
import { LiveRefresh } from "@/components/live-refresh";
import { SubmitButton } from "@/components/submit-button";
import { getSession } from "@/lib/auth";

export default async function Menunggu() {
  const { profile } = await getSession();
  if (!profile) redirect("/login");
  if (profile.role === "admin" || profile.approved) redirect("/dashboard");

  return (
    <AuthShell
      title="Menunggu persetujuan"
      subtitle={`Halo ${profile.name}, akunmu sudah terdaftar. Admin perpustakaan perlu menyetujuinya dulu.`}
      footer="Halaman ini terbuka sendiri setelah akun disetujui."
    >
      <LiveRefresh />
      <form action={signOut}>
        <SubmitButton className="btn-alt w-full">Keluar</SubmitButton>
      </form>
    </AuthShell>
  );
}

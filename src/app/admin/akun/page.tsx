import { changePassword, setRole } from "@/app/actions";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function Akun({ searchParams }: { searchParams: Search }) {
  await requireRole("admin");

  return (
    <>
      <Flash params={await searchParams} />
      <PageHeader title="Akun" description="Kata sandi Anda dan hak admin." />
      <div className="grid max-w-4xl gap-5 lg:grid-cols-2">
        <form action={changePassword} className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200">
              <Icon name="shield" className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">Ganti kata sandi</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                Gunakan kata sandi yang kuat dan tidak dipakai di akun lain.
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            <label className="field">
              <span className="label">Kata sandi lama</span>
              <input name="current_password" type="password" required autoComplete="current-password" />
            </label>
            <label className="field">
              <span className="label">Kata sandi baru</span>
              <input name="new_password" type="password" minLength={8} required autoComplete="new-password" />
              <span className="hint">Minimal 8 karakter.</span>
            </label>
          </div>
          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <SubmitButton className="btn">Simpan kata sandi</SubmitButton>
          </div>
        </form>

        <form action={setRole} className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
              <Icon name="students" className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">Peran pengguna</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                Jadikan akun sebagai admin atau kembalikan menjadi siswa.
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            <label className="field">
              <span className="label">NISN atau email</span>
              <input name="user" placeholder="cth. nama@email.com" required />
              <span className="hint">Masukkan NISN atau email pengguna yang sudah terdaftar.</span>
            </label>
            <label className="field">
              <span className="label">Peran</span>
              <select name="role" defaultValue="admin">
                <option value="admin">Admin</option>
                <option value="siswa">Siswa</option>
              </select>
            </label>
          </div>
          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <SubmitButton className="btn-alt">Ubah peran</SubmitButton>
          </div>
        </form>
      </div>
    </>
  );
}

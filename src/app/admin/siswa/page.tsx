import Form from "next/form";
import Link from "next/link";
import {
  approveStudent, createStudent, deactivateStudent, deleteStudent, resetPassword, updateStudent,
} from "@/app/actions";
import { ClassSelect } from "@/components/class-select";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, Flash, PageHeader, Table, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Class, User } from "@/generated/prisma/client";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function Fields({ student, classes }: { student?: User; classes: Class[] }) {
  return (
    <>
      <label className="field">
        <span className="label">Nama lengkap</span>
        <input name="full_name" defaultValue={student?.name} required />
      </label>
      <label className="field">
        <span className="label">Email</span>
        <input name="email" type="email" defaultValue={student?.email} required />
      </label>
      <label className="field">
        <span className="label">NISN</span>
        <input name="nisn" inputMode="numeric" defaultValue={student?.nisn ?? ""} />
      </label>
      <label className="field">
        <span className="label">Kelas</span>
        <ClassSelect classes={classes} defaultValue={student?.kelas} />
      </label>
      <label className="field">
        <span className="label">Nomor WhatsApp</span>
        <input name="phone" inputMode="tel" defaultValue={student?.phone ?? ""} placeholder="cth. 081234567890" />
      </label>
    </>
  );
}

export default async function Siswa({ searchParams }: { searchParams: Search }) {
  await requireRole("admin");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = params.status === "aktif" || params.status === "menunggu" ? params.status : undefined;
  const match = { contains: q, mode: "insensitive" as const };
  const where = {
    role: "siswa" as const,
    ...(q ? { OR: [{ name: match }, { nisn: match }, { email: match }, { kelas: match }] } : {}),
    ...(status === "aktif" ? { approved: true } : status === "menunggu" ? { approved: false } : {}),
  };
  const [students, classes, editing] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ approved: "asc" }, { kelas: "asc" }, { name: "asc" }],
      take: 100,
    }),
    db.class.findMany({ orderBy: { name: "asc" } }),
    params.ubah ? db.user.findFirst({ where: { id: params.ubah, role: "siswa" } }) : null,
  ]);

  // Tautan popup mempertahankan kata kunci pencarian dan filter.
  const href = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams({
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...extra,
    }).toString();
    return query ? `/admin/siswa?${query}` : "/admin/siswa";
  };
  const hasFilter = Boolean(q || status);

  return (
    <>
      <Flash params={params} />
      <PageHeader
        title="Siswa"
        description="Setujui pendaftaran dan kelola akun murid."
        actions={
          <Link href={href({ tambah: "1" })} scroll={false} className="btn">
            <Icon name="plus" className="size-4" />
            Tambah murid
          </Link>
        }
      />

      <Form action="/admin/siswa" className="toolbar">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1 sm:max-w-sm">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari nama, NISN, email, atau kelas…"
              aria-label="Cari murid"
              className="pl-9"
            />
          </div>
          <select name="status" defaultValue={status ?? ""} aria-label="Filter status akun" className="sm:w-44">
            <option value="">Semua status</option>
            <option value="menunggu">Belum disetujui</option>
            <option value="aktif">Aktif</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <SubmitButton className="btn btn-sm">Cari</SubmitButton>
          {hasFilter && (
            <Link href="/admin/siswa" className="btn-ghost btn-sm">
              Reset
            </Link>
          )}
        </div>
      </Form>

      {students.length === 0 ? (
        <EmptyState
          icon={hasFilter ? "search" : "students"}
          title={hasFilter ? "Tidak ada murid yang cocok" : "Belum ada murid"}
          description={hasFilter ? "Coba kata kunci atau filter lain." : "Murid yang mendaftar akan muncul di sini."}
          action={
            hasFilter ? (
              <Link href="/admin/siswa" className="btn-alt btn-sm">
                Hapus filter
              </Link>
            ) : (
              <Link href={href({ tambah: "1" })} scroll={false} className="btn btn-sm">
                <Icon name="plus" className="size-4" />
                Tambah murid
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-2">
          <Table
            head={
              <tr>
                <th>Nama</th>
                <th>NISN</th>
                <th>Kelas</th>
                <th>Email</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
              </tr>
            }
          >
            {students.map((student) => (
              <tr key={student.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">
                      {initials(student.name) || "S"}
                    </span>
                    <span className="font-medium text-slate-900">{student.name}</span>
                  </div>
                </td>
                <td className="num">{student.nisn ?? "–"}</td>
                <td>{student.kelas ?? "–"}</td>
                <td className="text-xs">{student.email}</td>
                <td>
                  <span className={`badge whitespace-nowrap ${student.approved ? "badge-returned" : "badge-waiting"}`}>
                    {student.approved ? "Aktif" : "Belum disetujui"}
                  </span>
                </td>
                <td>
                  <form className="flex flex-wrap items-center justify-end gap-1.5">
                    <input type="hidden" name="id" value={student.id} />
                    {student.approved ? (
                      <>
                        <Link href={href({ ubah: student.id })} scroll={false} className="btn-alt btn-sm">
                          Ubah
                        </Link>
                        <ConfirmButton
                          className="btn-alt btn-sm"
                          message={`Nonaktifkan akun ${student.name}? Antriannya dibatalkan.`}
                          formAction={deactivateStudent}
                        >
                          Nonaktifkan
                        </ConfirmButton>
                      </>
                    ) : (
                      <SubmitButton className="btn btn-sm" formAction={approveStudent}>
                        Setujui
                      </SubmitButton>
                    )}
                    <ConfirmButton
                      className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      message={`Hapus akun ${student.name}?`}
                      formAction={deleteStudent}
                    >
                      {student.approved ? "Hapus" : "Tolak"}
                    </ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </Table>
          {students.length === 100 && (
            <p className="text-xs text-slate-500">Menampilkan 100 pertama. Gunakan pencarian.</p>
          )}
        </div>
      )}

      {params.tambah && !editing && (
        <Modal key="baru" title="Tambah murid" closeHref={href()}>
          <form action={createStudent}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Fields classes={classes} />
              <label className="field">
                <span className="label">Kata sandi awal</span>
                <input name="password" type="password" minLength={8} required autoComplete="new-password" />
                <span className="hint">Minimal 8 karakter.</span>
              </label>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <Link href={href()} scroll={false} className="btn-alt">
                Batal
              </Link>
              <SubmitButton className="btn">Tambah murid</SubmitButton>
            </div>
          </form>
        </Modal>
      )}

      {editing && (
        <Modal key={editing.id} title="Ubah murid" closeHref={href()}>
          <form action={updateStudent}>
            <input type="hidden" name="id" value={editing.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Fields student={editing} classes={classes} />
            </div>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <Link href={href()} scroll={false} className="btn-alt">
                Batal
              </Link>
              <SubmitButton className="btn">Simpan perubahan</SubmitButton>
            </div>
          </form>
          <form action={resetPassword} className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <input type="hidden" name="id" value={editing.id} />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ganti kata sandi</h3>
            <p className="mt-1 text-xs text-slate-500">Atur ulang kata sandi murid. Minimal 8 karakter.</p>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="field min-w-[12rem] flex-1">
                <span className="label">Kata sandi baru</span>
                <input name="password" type="password" minLength={8} required autoComplete="new-password" />
              </label>
              <SubmitButton className="btn-alt">Ganti kata sandi</SubmitButton>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

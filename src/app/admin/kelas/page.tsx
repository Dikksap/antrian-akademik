import Link from "next/link";
import { deleteClass, saveClass } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, Flash, PageHeader, Table, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

const PATH = "/admin/kelas";

export default async function Kelas({ searchParams }: { searchParams: Search }) {
  await requireRole("admin");
  const params = await searchParams;
  const classes = await db.class.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { students: true } } },
  });
  const editing = classes.find((c) => c.name === params.ubah);

  return (
    <>
      <Flash params={params} />
      <PageHeader
        title="Kelas"
        description="Pilihan kelas saat murid mendaftar. Ganti nama ikut mengubah data murid."
        actions={
          <Link href="?tambah=1" scroll={false} className="btn">
            <Icon name="plus" className="size-4" />
            Tambah kelas
          </Link>
        }
      />

      {classes.length === 0 ? (
        <EmptyState
          icon="classes"
          title="Belum ada kelas"
          description="Tambahkan kelas agar murid bisa memilihnya saat mendaftar."
          action={
            <Link href="?tambah=1" scroll={false} className="btn btn-sm">
              <Icon name="plus" className="size-4" />
              Tambah kelas
            </Link>
          }
        />
      ) : (
        <Table
          head={
            <tr>
              <th>Nama kelas</th>
              <th>Jumlah murid</th>
              <th className="text-right">Aksi</th>
            </tr>
          }
        >
          {classes.map((kelas) => (
            <tr key={kelas.name}>
              <td className="font-medium text-slate-900">{kelas.name}</td>
              <td className="num">{kelas._count.students}</td>
              <td>
                <form className="flex items-center justify-end gap-1.5">
                  <input type="hidden" name="current" value={kelas.name} />
                  <Link href={`?ubah=${encodeURIComponent(kelas.name)}`} scroll={false} className="btn-alt btn-sm">
                    Ubah
                  </Link>
                  <ConfirmButton
                    className="btn-danger btn-sm"
                    message={`Hapus kelas "${kelas.name}"?`}
                    formAction={deleteClass}
                  >
                    Hapus
                  </ConfirmButton>
                </form>
              </td>
            </tr>
          ))}
        </Table>
      )}

      {(params.tambah || editing) && (
        <Modal key={editing?.name ?? ""} title={editing ? "Ubah kelas" : "Tambah kelas"} closeHref={PATH}>
          <form action={saveClass}>
            <input type="hidden" name="current" value={editing?.name ?? ""} />
            <label className="field">
              <span className="label">Nama kelas</span>
              <input name="name" defaultValue={editing?.name} required maxLength={10} placeholder="cth. 5A" />
            </label>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <Link href={PATH} scroll={false} className="btn-alt">
                Batal
              </Link>
              <SubmitButton className="btn">{editing ? "Simpan perubahan" : "Tambah kelas"}</SubmitButton>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

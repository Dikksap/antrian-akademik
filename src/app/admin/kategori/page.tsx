import Link from "next/link";
import { deleteCategory, saveCategory } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, Flash, PageHeader, Table, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

const PATH = "/admin/kategori";

export default async function Kategori({ searchParams }: { searchParams: Search }) {
  await requireRole("admin");
  const params = await searchParams;
  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { items: true } } },
  });
  const editing = categories.find((c) => String(c.id) === params.ubah);

  return (
    <>
      <Flash params={params} />
      <PageHeader
        title="Kategori"
        description="Kelompok barang di katalog."
        actions={
          <Link href="?tambah=1" scroll={false} className="btn">
            <Icon name="plus" className="size-4" />
            Tambah kategori
          </Link>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon="tag"
          title="Belum ada kategori"
          description="Buat kategori agar barang mudah dicari di katalog."
          action={
            <Link href="?tambah=1" scroll={false} className="btn btn-sm">
              <Icon name="plus" className="size-4" />
              Tambah kategori
            </Link>
          }
        />
      ) : (
        <Table
          head={
            <tr>
              <th>Nama kategori</th>
              <th>Jumlah barang</th>
              <th className="text-right">Aksi</th>
            </tr>
          }
        >
          {categories.map((category) => (
            <tr key={category.id}>
              <td className="font-medium text-slate-900">{category.name}</td>
              <td className="num">{category._count.items}</td>
              <td>
                <form className="flex items-center justify-end gap-1.5">
                  <input type="hidden" name="id" value={category.id} />
                  <Link href={`?ubah=${category.id}`} scroll={false} className="btn-alt btn-sm">
                    Ubah
                  </Link>
                  <ConfirmButton
                    className="btn-danger btn-sm"
                    message={`Hapus kategori "${category.name}"?`}
                    formAction={deleteCategory}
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
        <Modal key={editing?.id ?? "baru"} title={editing ? "Ubah kategori" : "Tambah kategori"} closeHref={PATH}>
          <form action={saveCategory}>
            <input type="hidden" name="id" value={editing?.id ?? ""} />
            <label className="field">
              <span className="label">Nama kategori</span>
              <input name="name" defaultValue={editing?.name} required maxLength={40} placeholder="cth. Buku pelajaran" />
            </label>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <Link href={PATH} scroll={false} className="btn-alt">
                Batal
              </Link>
              <SubmitButton className="btn">{editing ? "Simpan perubahan" : "Tambah kategori"}</SubmitButton>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

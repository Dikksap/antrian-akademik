import Form from "next/form";
import Link from "next/link";
import { deleteItem, saveItem } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { PhotoInput } from "@/components/photo-input";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, Flash, PageHeader, Table, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Category, Item } from "@/generated/prisma/client";

function ItemForm({
  item,
  categories,
  cancelHref,
}: {
  item?: Item;
  categories: Category[];
  cancelHref: string;
}) {
  return (
    <form action={saveItem}>
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-6">
        <label className="field sm:col-span-1">
          <span className="label">Kode</span>
          <input name="code" defaultValue={item?.code} required maxLength={20} className="uppercase" />
        </label>
        <label className="field sm:col-span-3">
          <span className="label">Nama barang</span>
          <input name="name" defaultValue={item?.name} required />
        </label>
        <label className="field sm:col-span-2">
          <span className="label">Kategori</span>
          <select name="category_id" defaultValue={item?.categoryId} required>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <PhotoInput itemId={item?.id} path={item?.photoPath ?? null} />
        <label className="field sm:col-span-6">
          <span className="label">Keterangan (boleh kosong)</span>
          <input name="description" defaultValue={item?.description} />
        </label>
        <label className="field sm:col-span-2">
          <span className="label">Stok</span>
          <input name="stock" type="number" min={0} max={1000} required defaultValue={item?.stock ?? 1} />
        </label>
        <label className="field sm:col-span-2">
          <span className="label">Lama pinjam (hari)</span>
          <input name="loan_days" type="number" min={1} max={60} required defaultValue={item?.loanDays ?? 7} />
        </label>
        <label className="flex items-center gap-2.5 self-end rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-medium text-slate-700 sm:col-span-2">
          <input type="checkbox" name="is_active" defaultChecked={item?.isActive ?? true} />
          Tampil di katalog
        </label>
      </div>
      <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <Link href={cancelHref} scroll={false} className="btn-alt">
          Batal
        </Link>
        <SubmitButton className="btn">{item ? "Simpan perubahan" : "Tambah barang"}</SubmitButton>
      </div>
    </form>
  );
}

export default async function Barang({ searchParams }: { searchParams: Search }) {
  await requireRole("admin");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const categoryId = Number(params.kategori) || undefined;
  const status = params.status === "aktif" || params.status === "nonaktif" ? params.status : undefined;
  const hasFilter = Boolean(q || categoryId || status);

  const where = {
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { code: { contains: q, mode: "insensitive" as const } },
      ],
    }),
    ...(categoryId ? { categoryId } : {}),
    ...(status === "aktif" ? { isActive: true } : status === "nonaktif" ? { isActive: false } : {}),
  };

  const [items, categories] = await Promise.all([
    db.item.findMany({ where, orderBy: [{ category: { name: "asc" } }, { name: "asc" }], include: { category: true } }),
    db.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  const editing = items.find((item) => String(item.id) === params.ubah);

  const href = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams({
      ...(q ? { q } : {}),
      ...(categoryId ? { kategori: String(categoryId) } : {}),
      ...(status ? { status } : {}),
      ...extra,
    }).toString();
    return query ? `/admin/barang?${query}` : "/admin/barang";
  };

  return (
    <>
      <Flash params={params} />
      <PageHeader
        title="Barang"
        description="Stok adalah jumlah unit yang dimiliki perpustakaan."
        actions={
          <Link href={href({ tambah: "1" })} scroll={false} className="btn">
            <Icon name="plus" className="size-4" />
            Tambah barang
          </Link>
        }
      />

      <Form action="/admin/barang" className="toolbar">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
            <input name="q" defaultValue={q} placeholder="Cari nama atau kode…" aria-label="Cari barang" className="pl-9" />
          </div>
          <select name="kategori" defaultValue={categoryId ? String(categoryId) : ""} aria-label="Filter kategori" className="sm:w-40">
            <option value="">Semua kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={status ?? ""} aria-label="Filter status" className="sm:w-40">
            <option value="">Semua status</option>
            <option value="aktif">Tampil</option>
            <option value="nonaktif">Disembunyikan</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <SubmitButton className="btn btn-sm">Terapkan</SubmitButton>
          {hasFilter && (
            <Link href="/admin/barang" className="btn-ghost btn-sm">
              Reset
            </Link>
          )}
        </div>
      </Form>

      {items.length === 0 ? (
        <EmptyState
          icon={hasFilter ? "search" : "items"}
          title={hasFilter ? "Barang tidak ditemukan" : "Belum ada barang"}
          description={
            hasFilter
              ? "Coba ubah kata kunci atau filter yang dipakai."
              : "Tambahkan barang pertama agar mulai tampil di katalog."
          }
          action={
            hasFilter ? (
              <Link href="/admin/barang" className="btn-alt btn-sm">
                Hapus filter
              </Link>
            ) : (
              <Link href={href({ tambah: "1" })} scroll={false} className="btn btn-sm">
                <Icon name="plus" className="size-4" />
                Tambah barang
              </Link>
            )
          }
        />
      ) : (
        <Table
          head={
            <tr>
              <th>Foto</th>
              <th>Barang</th>
              <th>Kategori</th>
              <th>Stok</th>
              <th>Status</th>
              <th className="text-right">Aksi</th>
            </tr>
          }
        >
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                {item.photoPath ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/items/${item.id}/photo?v=${item.photoPath}`}
                    alt={`Foto ${item.name}`}
                    className="size-11 rounded-lg border border-slate-200 bg-slate-50 object-contain"
                  />
                ) : (
                  <span
                    aria-label="Tanpa foto"
                    className="grid size-11 place-items-center rounded-lg bg-slate-100 text-slate-400"
                  >
                    <Icon name="image" className="size-5" />
                  </span>
                )}
              </td>
              <td>
                <span className="block font-medium text-slate-900">{item.name}</span>
                <span className="num text-[11px] text-slate-500">{item.code}</span>
              </td>
              <td>
                <span className="badge badge-muted">{item.category.name}</span>
              </td>
              <td className="num font-medium">{item.stock}</td>
              <td>
                <span className={`badge whitespace-nowrap ${item.isActive ? "badge-returned" : "badge-muted"}`}>
                  {item.isActive ? "Tampil" : "Disembunyikan"}
                </span>
              </td>
              <td>
                <form className="flex items-center justify-end gap-1.5">
                  <input type="hidden" name="id" value={item.id} />
                  <Link href={href({ ubah: String(item.id) })} scroll={false} className="btn-alt btn-sm">
                    Ubah
                  </Link>
                  <ConfirmButton
                    className="btn-danger btn-sm"
                    message={`Hapus barang "${item.name}"?`}
                    formAction={deleteItem}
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
        <Modal key={editing?.id ?? "baru"} title={editing ? "Ubah barang" : "Tambah barang"} closeHref={href()}>
          <ItemForm item={editing} categories={categories} cancelHref={href()} />
        </Modal>
      )}
    </>
  );
}

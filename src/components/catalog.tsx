"use client";

import { useMemo, useState } from "react";
import { cancelLoan, requestLoan } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { CardSkeleton } from "@/components/skeleton";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, STATUS_LABEL } from "@/components/ui";
import { formatShortDate } from "@/lib/notifications/templates";
import type { CatalogItem } from "@/lib/loans/loans";
import { useLive } from "@/lib/use-live";

function ItemCard({ item }: { item: CatalogItem }) {
  const { mine } = item;
  const free = item.available > 0 && item.queue === 0;
  const firstBorrower = item.borrowers[0];

  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative">
        {item.photoPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/items/${item.id}/photo?v=${item.photoPath}`}
            alt={item.name}
            loading="lazy"
            className="aspect-[16/10] w-full bg-slate-50 object-contain"
          />
        ) : (
          <div className="grid aspect-[16/10] w-full place-items-center bg-slate-50 text-slate-300">
            <Icon name="image" className="size-7" />
          </div>
        )}
        <span
          className={`badge absolute left-2.5 top-2.5 bg-white/95 shadow-xs ${item.available > 0 ? "badge-returned" : "badge-late"}`}
        >
          {item.available > 0 ? `Tersedia ${item.available}` : "Stok habis"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div>
          <p className="truncate text-sm font-semibold text-slate-900" title={item.name}>
            {item.name}
          </p>
          <p className="num mt-0.5 truncate text-[11px] text-slate-500">
            {item.code} · {item.category}
          </p>
        </div>

        {item.description && <p className="line-clamp-1 text-xs text-slate-500">{item.description}</p>}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Icon name="items" className="size-3.5 text-slate-400" />
            Stok {item.stock}
          </span>
          {item.queue > 0 && (
            <span className="inline-flex items-center gap-1">
              <Icon name="clock" className="size-3.5 text-slate-400" />
              Antrian {item.queue}
            </span>
          )}
        </div>

        {firstBorrower && (
          <p className="truncate text-[11px] text-slate-500">
            Dipinjam {firstBorrower.name}
            {firstBorrower.kelas ? ` (${firstBorrower.kelas})` : ""} · kembali {formatShortDate(firstBorrower.dueDate)}
            {item.borrowers.length > 1 && ` · +${item.borrowers.length - 1}`}
            {firstBorrower.overdue && <span className="font-medium text-rose-600"> · terlambat</span>}
          </p>
        )}

        {mine ? (
          <div className="mt-auto flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
            <span className="truncate">
              Kamu: {STATUS_LABEL[mine.status]}
              {mine.position ? ` (ke-${mine.position})` : ""}
            </span>
            {mine.status !== "borrowed" && (
              <form className="shrink-0">
                <input type="hidden" name="loan_id" value={mine.loanId} />
                <ConfirmButton
                  className="rounded-md px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                  message={`Batalkan permintaan "${item.name}"?`}
                  formAction={cancelLoan}
                >
                  Batalkan
                </ConfirmButton>
              </form>
            )}
          </div>
        ) : (
          <form action={requestLoan} className="mt-auto">
            <input type="hidden" name="item_id" value={item.id} />
            <SubmitButton className={`${free ? "btn" : "btn-alt"} btn-sm w-full`}>
              {free ? "Pinjam" : "Ikut antri"}
            </SubmitButton>
          </form>
        )}
      </div>
    </article>
  );
}

export function Catalog({ renderedAt }: { renderedAt: string }) {
  const { data, failed } = useLive<CatalogItem[]>("/api/loans/catalog", renderedAt);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");

  const categories = useMemo(() => [...new Set((data ?? []).map((item) => item.category))], [data]);
  const activeCategory = category !== "Semua" && !categories.includes(category) ? "Semua" : category;
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return (data ?? []).filter((item) => {
      const matchCategory = activeCategory === "Semua" || item.category === activeCategory;
      const matchQuery =
        !keyword ||
        item.name.toLowerCase().includes(keyword) ||
        item.code.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword) ||
        item.description.toLowerCase().includes(keyword);
      return matchCategory && matchQuery;
    });
  }, [data, query, activeCategory]);

  if (failed && !data) return <p role="alert" className="flash flash-error">Katalog tidak dapat dimuat.</p>;
  if (!data) return <CardSkeleton />;
  if (!data.length) return <EmptyState compact title="Katalog masih kosong" description="Hubungi admin perpustakaan." />;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari barang atau kode…"
            aria-label="Cari di katalog"
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={activeCategory}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter kategori"
            className="min-w-0 flex-1 sm:!w-44 sm:flex-none"
          >
            <option value="Semua">Semua kategori</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <span className="hidden shrink-0 text-xs text-slate-500 sm:block">{filtered.length} barang</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          compact
          icon="search"
          title="Barang tidak ditemukan"
          description="Coba kata kunci lain atau pilih semua kategori."
          action={
            <button
              type="button"
              className="btn-alt btn-sm"
              onClick={() => {
                setQuery("");
                setCategory("Semua");
              }}
            >
              Hapus filter
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

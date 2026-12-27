export function CardSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat data" className="animate-pulse">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="rounded-2xl border border-slate-200/70 bg-white p-3.5">
            <div className="aspect-[16/10] w-full rounded-xl bg-slate-200/60" />
            <div className="mt-3 h-3.5 w-2/3 rounded bg-slate-200/70" />
            <div className="mt-2 h-3 w-1/3 rounded bg-slate-200/50" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat data"
      className="grid animate-pulse gap-5"
    >
      <div className="h-64 rounded-2xl bg-slate-200/60" />
      <div className="h-64 rounded-2xl bg-slate-200/60" />
    </div>
  );
}

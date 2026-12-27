export default function AdminLoading() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat halaman admin" className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-8 w-48 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-80 max-w-full rounded bg-slate-200/60" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="h-28 rounded-2xl border border-slate-200/70 bg-white/70" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 rounded-2xl border border-slate-200/70 bg-white/70 lg:col-span-2" />
        <div className="h-72 rounded-2xl border border-slate-200/70 bg-white/70" />
      </div>
    </div>
  );
}

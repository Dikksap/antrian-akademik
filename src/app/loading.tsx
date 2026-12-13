export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div role="status" aria-busy="true" aria-label="Memuat halaman" className="animate-pulse space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-lg bg-slate-200/80" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-200/60" />
        </div>
        <div className="h-16 rounded-2xl bg-slate-200/60" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-48 rounded-2xl bg-slate-200/60" />
          <div className="h-48 rounded-2xl bg-slate-200/60" />
        </div>
      </div>
    </div>
  );
}

export default function AdminLoading() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat halaman admin" className="animate-pulse space-y-4">
      <div className="h-6 w-full rounded bg-slate-200" />
      <div className="h-8 w-1/4 rounded bg-slate-200" />
      <div className="h-12 rounded-lg bg-slate-200" />
      <div className="h-12 rounded-lg bg-slate-200" />
      <div className="h-40 rounded-lg bg-slate-200" />
    </div>
  );
}

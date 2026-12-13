export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat halaman" className="animate-pulse space-y-4">
      <div className="h-6 w-full rounded bg-slate-200" />
      <div className="h-8 w-1/3 rounded bg-slate-200" />
      <div className="h-32 rounded-lg bg-slate-200" />
      <div className="h-24 rounded-lg bg-slate-200" />
    </div>
  );
}

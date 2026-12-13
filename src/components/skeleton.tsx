export function TicketSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat data antrian" className="animate-pulse">
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className="h-48 rounded-2xl bg-slate-200/60" />
        ))}
      </div>
    </div>
  );
}

export function QueueSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat data antrian"
      className="grid animate-pulse gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      <div className="h-64 rounded-2xl bg-slate-200/60" />
      <div className="h-64 rounded-2xl bg-slate-200/60" />
    </div>
  );
}

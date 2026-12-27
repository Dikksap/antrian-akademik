import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

export type Search = Promise<Record<string, string | undefined>>;

export const STATUS_LABEL: Record<string, string> = {
  waiting: "Antri",
  ready: "Siap diambil",
  borrowed: "Belum dikembalikan",
  returned: "Sudah dikembalikan",
  cancelled: "Dibatalkan",
  late: "Terlambat",
};

const STATUS_TONE: Record<string, string> = {
  waiting: "badge-waiting",
  ready: "badge-ready",
  borrowed: "badge-borrowed",
  returned: "badge-returned",
  cancelled: "badge-muted",
  late: "badge-late",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge whitespace-nowrap ${STATUS_TONE[status] ?? "badge-muted"}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Flash({ params }: { params: Record<string, string | undefined> }) {
  if (params.error)
    return (
      <p role="alert" className="flash flash-error">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
        {params.error}
      </p>
    );
  if (params.ok)
    return (
      <p role="status" className="flash flash-ok">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12 2.5 2.5 4.5-5" />
        </svg>
        {params.ok}
      </p>
    );
  return null;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const STAT_TONE: Record<string, string> = {
  default: "text-slate-900",
  brand: "text-brand-700",
  sky: "text-sky-600",
  emerald: "text-emerald-600",
  amber: "text-amber-600",
  rose: "text-rose-600",
};

const STAT_ICON_TONE: Record<string, string> = {
  default: "bg-slate-50 text-slate-600 ring-slate-200/80",
  brand: "bg-brand-50 text-brand-700 ring-brand-200/80",
  sky: "bg-sky-50 text-sky-700 ring-sky-200/80",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  amber: "bg-amber-50 text-amber-700 ring-amber-200/80",
  rose: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  icon,
  className = "",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: keyof typeof STAT_TONE;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`card flex items-start justify-between gap-3 p-4 sm:p-5 ${className}`}>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
        <p className={`num mt-2 text-3xl font-bold leading-none tracking-tight ${STAT_TONE[tone] ?? STAT_TONE.default}`}>
          {value}
        </p>
        {hint && <p className="mt-2 text-xs leading-relaxed text-slate-500">{hint}</p>}
      </div>
      {icon && (
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${STAT_ICON_TONE[tone] ?? STAT_ICON_TONE.default}`}
        >
          {icon}
        </span>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "bookOpen",
  compact = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: IconName;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white/60 text-center ${
        compact ? "px-5 py-6" : "px-6 py-10"
      }`}
    >
      <span
        aria-hidden="true"
        className={`grid place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100 ${
          compact ? "size-9" : "size-11"
        }`}
      >
        <Icon name={icon} className={compact ? "size-4" : "size-5"} />
      </span>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && <p className="max-w-sm text-xs leading-relaxed text-slate-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

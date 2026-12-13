export type ReportRow = {
  service_date: string; code: string; service_name: string; status: string;
  created_at: string; called_at: string | null; started_at: string | null; finished_at: string | null;
  wait_minutes: number | null; service_minutes: number | null;
};

export function stats(values: (number | string | null)[]) {
  const v = values.filter((x) => x !== null).map(Number).sort((a, b) => a - b);
  if (!v.length) return { n: 0, mean: null, median: null };
  const mid = Math.floor(v.length / 2);
  return {
    n: v.length,
    mean: v.reduce((a, b) => a + b, 0) / v.length,
    median: v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2,
  };
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula injection di Excel
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\r\n");
}

export function dateRange(from?: string | null, to?: string | null) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const valid = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : today);
  return { from: valid(from), to: valid(to) };
}

export type ReportRow = {
  requested_date: string; item_code: string; item_name: string; category: string;
  borrower: string; nisn: string | null; kelas: string | null; status: string;
  borrowed_date: string | null; due_date: string | null; returned_date: string | null;
  days_late: number | null;
};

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

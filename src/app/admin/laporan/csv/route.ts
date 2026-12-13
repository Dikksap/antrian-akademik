import { requireRole } from "@/lib/auth";
import { dateRange, toCsv } from "@/lib/report";

export async function GET(request: Request) {
  const { supabase } = await requireRole("petugas", "admin");
  const q = new URL(request.url).searchParams;
  const { from, to } = dateRange(q.get("dari"), q.get("sampai"));

  const rows: Record<string, unknown>[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase
      .rpc("report_tickets", { p_from: from, p_to: to })
      .range(start, start + 999);
    if (error) return new Response("Gagal memuat laporan", { status: 500 });
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) break;
  }
  return new Response("﻿" + toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="antrian_${from}_${to}.csv"`,
    },
  });
}

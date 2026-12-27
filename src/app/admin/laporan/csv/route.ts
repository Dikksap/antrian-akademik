import { requireRole } from "@/lib/auth";
import { reportLoans } from "@/lib/loans/loans";
import { dateRange, toCsv } from "@/lib/report";

export async function GET(request: Request) {
  const { profile } = await requireRole("admin");
  const q = new URL(request.url).searchParams;
  const { from, to } = dateRange(q.get("dari"), q.get("sampai"));

  let rows;
  try {
    rows = await reportLoans(profile.id, from, to);
  } catch (e) {
    console.error("Laporan CSV gagal:", e);
    return new Response("Gagal memuat laporan", { status: 500 });
  }
  return new Response("﻿" + toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="peminjaman_${from}_${to}.csv"`,
    },
  });
}

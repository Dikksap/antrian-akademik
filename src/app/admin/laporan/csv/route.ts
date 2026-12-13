import { requireRole } from "@/lib/auth";
import { reportTickets } from "@/lib/queue/tickets";
import { dateRange, toCsv } from "@/lib/report";

export async function GET(request: Request) {
  const { profile } = await requireRole("petugas", "admin");
  const q = new URL(request.url).searchParams;
  const { from, to } = dateRange(q.get("dari"), q.get("sampai"));

  let rows;
  try {
    rows = await reportTickets(profile.id, from, to);
  } catch (e) {
    console.error("Laporan CSV gagal:", e);
    return new Response("Gagal memuat laporan", { status: 500 });
  }
  return new Response("﻿" + toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="antrian_${from}_${to}.csv"`,
    },
  });
}

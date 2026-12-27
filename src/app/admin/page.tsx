import Link from "next/link";
import { Icon } from "@/components/icons";
import { LiveRefresh } from "@/components/live-refresh";
import { PageHeader, StatCard } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateValue, todayWib } from "@/lib/loans/common";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function shortDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export default async function Ringkasan() {
  await requireRole("admin");
  const today = todayWib();
  const todayDate = dateValue(today);
  const [pending, ready, borrowed, overdue, waiting, pendingStudents, overdueLoans] = await Promise.all([
    db.user.count({ where: { role: "siswa", approved: false } }),
    db.loan.count({ where: { status: "ready" } }),
    db.loan.count({ where: { status: "borrowed" } }),
    db.loan.count({ where: { status: "borrowed", dueDate: { lt: todayDate } } }),
    db.loan.count({ where: { status: "waiting" } }),
    db.user.findMany({
      where: { role: "siswa", approved: false },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, name: true, email: true, kelas: true },
    }),
    db.loan.findMany({
      where: { status: "borrowed", dueDate: { lt: todayDate } },
      orderBy: { dueDate: "asc" },
      take: 3,
      select: {
        id: true,
        dueDate: true,
        item: { select: { name: true } },
        user: { select: { name: true, kelas: true } },
      },
    }),
  ]);

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const cards = [
    {
      href: "/admin/siswa?status=menunggu",
      label: "Menunggu persetujuan",
      value: pending,
      hint: "Pendaftaran murid baru",
      tone: "amber",
      icon: "userPlus",
    },
    {
      href: "/admin/peminjaman",
      label: "Siap diambil",
      value: ready,
      hint: "Menunggu diserahkan",
      tone: "brand",
      icon: "package",
    },
    {
      href: "/admin/peminjaman",
      label: "Sedang dipinjam",
      value: borrowed,
      hint: "Belum dikembalikan",
      tone: "sky",
      icon: "loans",
    },
    {
      href: "/admin/peminjaman",
      label: "Terlambat",
      value: overdue,
      hint: "Melewati batas kembali",
      tone: "rose",
      icon: "alert",
    },
    {
      href: "/admin/peminjaman",
      label: "Antri",
      value: waiting,
      hint: "Menunggu stok tersedia",
      tone: "default",
      icon: "clock",
    },
  ] as const;

  const quickActions = [
    { href: "/admin/barang?tambah=1", label: "Tambah barang", icon: "plus" },
    { href: "/admin/siswa?tambah=1", label: "Tambah murid", icon: "userPlus" },
    { href: "/admin/peminjaman", label: "Proses peminjaman", icon: "loans" },
    { href: "/admin/laporan", label: "Lihat laporan", icon: "report" },
  ] as const;

  const attentionCount = pending + overdue;

  return (
    <>
      <LiveRefresh />
      <PageHeader
        title="Ringkasan"
        description={`Keadaan perpustakaan saat ini · ${todayLabel}`}
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-xs">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            Diperbarui otomatis
          </span>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="block rounded-2xl">
            <StatCard
              className="card-hover h-full"
              label={card.label}
              value={card.value}
              hint={card.hint}
              tone={card.tone}
              icon={<Icon name={card.icon} className="size-5" />}
            />
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">Perlu ditangani</h2>
              <p className="mt-0.5 text-xs text-slate-500">Persetujuan akun dan pengembalian yang lewat batas.</p>
            </div>
            <span className={`badge ${attentionCount > 0 ? "badge-waiting" : "badge-returned"}`}>
              {attentionCount > 0 ? `${attentionCount} item` : "Beres"}
            </span>
          </div>

          {attentionCount === 0 ? (
            <div className="px-5 py-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                  <Icon name="check" className="size-5" />
                </span>
                <p className="text-sm font-semibold text-slate-700">Semua sudah beres</p>
                <p className="max-w-sm text-xs text-slate-500">
                  Tidak ada pendaftaran yang menunggu atau peminjaman yang terlambat.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              <div className="px-5 py-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Icon name="students" className="size-4 text-amber-600" />
                    Persetujuan murid
                    <span className="num rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700 ring-1 ring-inset ring-amber-200">
                      {pending}
                    </span>
                  </h3>
                  <Link
                    href="/admin/siswa?status=menunggu"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Lihat semua
                    <Icon name="chevronRight" className="size-3.5" />
                  </Link>
                </div>
                {pendingStudents.length === 0 ? (
                  <p className="text-sm text-slate-500">Tidak ada pendaftaran baru.</p>
                ) : (
                  <ul className="space-y-2">
                    {pendingStudents.map((student) => (
                      <li key={student.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-slate-200">
                            {initials(student.name) || "S"}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{student.name}</p>
                            <p className="truncate text-xs text-slate-500">
                              {student.kelas ?? "Belum ada kelas"} · {student.email}
                            </p>
                          </div>
                        </div>
                        <span className="badge badge-waiting hidden sm:inline-flex">Menunggu</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="px-5 py-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Icon name="alert" className="size-4 text-rose-600" />
                    Keterlambatan
                    <span className="num rounded-full bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700 ring-1 ring-inset ring-rose-200">
                      {overdue}
                    </span>
                  </h3>
                  <Link
                    href="/admin/peminjaman"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Lihat semua
                    <Icon name="chevronRight" className="size-3.5" />
                  </Link>
                </div>
                {overdueLoans.length === 0 ? (
                  <p className="text-sm text-slate-500">Tidak ada peminjaman yang terlambat.</p>
                ) : (
                  <ul className="space-y-2">
                    {overdueLoans.map((loan) => (
                      <li
                        key={loan.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/40 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{loan.item.name}</p>
                          <p className="truncate text-xs text-slate-500">
                            {loan.user.name}
                            {loan.user.kelas ? ` · ${loan.user.kelas}` : ""}
                            {loan.dueDate ? ` · batas ${shortDate(loan.dueDate)}` : ""}
                          </p>
                        </div>
                        <Link href="/admin/peminjaman" className="btn btn-sm">
                          Tangani
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">Aksi cepat</h2>
          <p className="mt-0.5 text-xs text-slate-500">Pintasan pekerjaan yang sering dilakukan.</p>
          <div className="mt-4 grid gap-2">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group flex items-center gap-3 rounded-xl border border-slate-200/80 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:bg-brand-50/60 hover:text-brand-800"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200/80 transition group-hover:bg-white group-hover:text-brand-700 group-hover:ring-brand-200">
                  <Icon name={action.icon} className="size-4" />
                </span>
                {action.label}
                <Icon
                  name="chevronRight"
                  className="ml-auto size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500"
                />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

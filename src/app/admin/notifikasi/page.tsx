import { Icon } from "@/components/icons";
import { LiveRefresh } from "@/components/live-refresh";
import { EmptyState, PageHeader, StatCard, Table } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

const NOTIFY_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Menunggu", tone: "badge-waiting" },
  sent: { label: "Terkirim", tone: "badge-returned" },
  failed: { label: "Gagal", tone: "badge-late" },
};

const NOTIFY_EVENT: Record<string, string> = {
  queued: "Masuk antrian",
  ready: "Siap diambil",
  borrowed: "Diserahkan",
  due_soon: "Pengingat H-1",
  due_today: "Jatuh tempo",
  overdue: "Terlambat",
  returned: "Dikembalikan",
  expired: "Jatah batal",
};

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
};

export default async function Notifikasi() {
  await requireRole("admin");
  const log = await db.notification.findMany({
    orderBy: { id: "desc" },
    take: 50,
    include: { user: { select: { name: true } } },
  });
  const pending = log.filter((row) => row.status === "pending").length;
  const sent = log.filter((row) => row.status === "sent").length;
  const failed = log.filter((row) => row.status === "failed").length;
  const timeFormat = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

  return (
    <>
      <LiveRefresh />
      <PageHeader title="Notifikasi" description="50 pesan terakhir ke WhatsApp/Telegram." />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Menunggu"
          value={pending}
          hint="Belum terkirim"
          tone="amber"
          icon={<Icon name="clock" className="size-5" />}
        />
        <StatCard
          label="Terkirim"
          value={sent}
          hint="Berhasil dikirim"
          tone="emerald"
          icon={<Icon name="check" className="size-5" />}
        />
        <StatCard
          label="Gagal"
          value={failed}
          hint="Perlu pengiriman ulang"
          tone="rose"
          icon={<Icon name="alert" className="size-5" />}
        />
      </div>

      {log.length === 0 ? (
        <EmptyState
          icon="notifications"
          title="Belum ada notifikasi"
          description="Notifikasi yang dikirim ke murid akan tercatat di sini."
        />
      ) : (
        <Table
          head={
            <tr>
              <th>Waktu</th>
              <th>Murid</th>
              <th>Kanal</th>
              <th>Peristiwa</th>
              <th>Status</th>
              <th>Percobaan</th>
              <th>Galat terakhir</th>
            </tr>
          }
        >
          {log.map((row) => {
            const status = NOTIFY_STATUS[row.status] ?? { label: row.status, tone: "badge-muted" };
            return (
              <tr key={row.id}>
                <td className="num whitespace-nowrap text-xs text-slate-500">{timeFormat.format(row.createdAt)}</td>
                <td className="font-medium text-slate-900">{row.user.name}</td>
                <td className="text-xs font-medium text-slate-600">{CHANNEL_LABEL[row.channel] ?? row.channel}</td>
                <td className="text-xs">{NOTIFY_EVENT[row.event] ?? row.event}</td>
                <td>
                  <span className={`badge whitespace-nowrap ${status.tone}`}>{status.label}</span>
                </td>
                <td className="num text-xs text-slate-500">{row.attempts}</td>
                <td className="max-w-[14rem] truncate text-xs text-slate-500" title={row.lastError ?? undefined}>
                  {row.lastError ?? "—"}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}

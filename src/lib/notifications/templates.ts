export type NotificationEvent =
  | "queued" | "ready" | "borrowed" | "due_soon" | "due_today" | "overdue" | "returned" | "expired";
export type Payload = {
  name: string;
  item: string;
  dueDate: string | null; // "YYYY-MM-DD"
  position: number | null;
};

/** "2026-12-29" menjadi "Selasa, 29 Desember 2026". */
export const formatDate = (day: string) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** "2026-12-29" menjadi "29 Des 2026". */
export const formatShortDate = (day: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );

export function renderMessage(event: NotificationEvent, p: Payload): string {
  const due = p.dueDate ? formatDate(p.dueDate) : "-";
  const body: Record<NotificationEvent, string> = {
    queued: `Stok ${p.item} sedang habis. Kamu masuk antrian urutan ke-${p.position}. Kami kabari saat giliranmu.`,
    ready: `${p.item} SIAP DIAMBIL di perpustakaan. Ambil paling lambat besok, ya.`,
    borrowed: `Kamu meminjam ${p.item}. Kembalikan paling lambat ${due}.`,
    due_soon: `Pengingat: ${p.item} harus dikembalikan besok, ${due}.`,
    due_today: `Hari ini batas pengembalian ${p.item}. Mohon dikembalikan ke perpustakaan.`,
    overdue: `${p.item} BELUM DIKEMBALIKAN. Batasnya ${due}. Segera kembalikan ke perpustakaan.`,
    returned: `${p.item} sudah dikembalikan. Terima kasih!`,
    expired: `Jatah ${p.item} dibatalkan karena tidak diambil. Kamu bisa meminta lagi di katalog.`,
  };
  return `Halo ${p.name || "Siswa"},\n${body[event]}\n\n— Perpustakaan SDN 02 Sukaagung Barat`;
}

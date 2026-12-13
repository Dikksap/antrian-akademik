export type NotificationEvent = "created" | "near" | "called" | "skipped" | "done";
export type Payload = {
  name: string;
  code: string;
  service: string;
  counter: string | null;
  ahead: number;
};

export function renderMessage(event: NotificationEvent, p: Payload): string {
  const head = `Halo ${p.name || "Mahasiswa"},`;
  const body: Record<NotificationEvent, string> = {
    created: `Nomor antrian Anda ${p.code} untuk layanan ${p.service}. Antrian di depan Anda: ${p.ahead}.`,
    near: `Giliran Anda (${p.code}, ${p.service}) sudah dekat. Antrian di depan: ${p.ahead}. Mohon menuju ruang layanan.`,
    called: `Nomor ${p.code} DIPANGGIL. Silakan menuju ${p.counter ?? "loket layanan"} sekarang.`,
    skipped: `Nomor ${p.code} dilewati karena Anda tidak hadir saat dipanggil. Silakan ambil nomor baru bila masih memerlukan layanan.`,
    done: `Layanan ${p.service} (${p.code}) telah selesai. Terima kasih.`,
  };
  return `${head}\n${body[event]}\n\n— Bagian Akademik UMPRI`;
}

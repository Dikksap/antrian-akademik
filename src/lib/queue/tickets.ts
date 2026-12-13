import type { TicketStatus } from "../../generated/prisma/client";
import { db } from "../db";
import type { ReportRow } from "../report";
import { QueueError, assertRole, dateValue, timeText, timeWib, todayWib, transaction } from "./common";
import { enqueueNotification, notifyNear } from "./notify";

const ACTIVE: TicketStatus[] = ["waiting", "called", "serving"];

// ───────────── Mahasiswa ─────────────

export function takeTicket(userId: string, serviceId: number) {
  return transaction(async (tx) => {
    const service = Number.isInteger(serviceId)
      ? await tx.service.findFirst({ where: { id: serviceId, isActive: true } })
      : null;
    if (!service) throw new QueueError("Layanan tidak tersedia");

    const cfg = await tx.setting.findUniqueOrThrow({ where: { id: 1 } });
    const now = timeWib();
    if (
      (cfg.openTime && now < timeText(cfg.openTime)) ||
      (cfg.closeTime && now > timeText(cfg.closeTime))
    ) {
      throw new QueueError("Di luar jam layanan");
    }

    // Serialisasi penomoran per layanan per hari agar tidak ada nomor ganda.
    const day = todayWib();
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${serviceId}::int, (${day}::date - date '2000-01-01'))`;

    const today = { serviceId, serviceDate: dateValue(day) };
    if (await tx.ticket.findFirst({ where: { ...today, userId, status: { in: ACTIVE } } })) {
      throw new QueueError("Anda masih memiliki antrian aktif pada layanan ini");
    }

    const { _max } = await tx.ticket.aggregate({ where: today, _max: { seq: true } });
    const seq = (_max.seq ?? 0) + 1;
    if (service.dailyQuota !== null && seq > service.dailyQuota) {
      throw new QueueError("Kuota layanan hari ini sudah habis");
    }

    const ahead = await tx.ticket.count({ where: { ...today, status: "waiting" } });
    const ticket = await tx.ticket.create({
      data: {
        ...today,
        userId,
        seq,
        code: `${service.code}-${String(seq).padStart(3, "0")}`,
        nearNotified: ahead < cfg.nearThreshold,
      },
    });
    await enqueueNotification(tx, ticket.id, "created");
    return ticket;
  });
}

export function cancelTicket(userId: string, ticketId: string) {
  return transaction(async (tx) => {
    const [cancelled] = await tx.ticket.updateManyAndReturn({
      where: { id: ticketId, userId, status: "waiting" },
      data: { status: "cancelled", finishedAt: new Date() },
    });
    if (!cancelled) throw new QueueError("Antrian tidak dapat dibatalkan");
    await notifyNear(tx, cancelled.serviceId);
  });
}

export type MyTicket = {
  id: string; code: string; service_name: string; status: TicketStatus;
  counter_name: string | null; ahead: number; estimate_minutes: number;
};

/** Hanya tiket milik `userId`. */
export function myTickets(userId: string) {
  const day = todayWib();
  // Estimasi = (antrian di depan + yang sedang dilayani) x rata-rata durasi / loket aktif
  return db.$queryRaw<MyTicket[]>`
    SELECT t.id, t.code, s.name AS service_name, t.status::text AS status, c.name AS counter_name,
           a.ahead,
           CASE WHEN t.status = 'waiting'
                THEN ceil((a.ahead + a.busy)::numeric * s.avg_minutes / greatest(a.busy, 1))::int
                ELSE 0 END AS estimate_minutes
    FROM antrian.tickets t
    JOIN antrian.services s ON s.id = t.service_id
    LEFT JOIN antrian.counters c ON c.id = t.counter_id
    CROSS JOIN LATERAL (
      SELECT (count(*) FILTER (WHERE w.status = 'waiting' AND w.seq < t.seq))::int AS ahead,
             (count(*) FILTER (WHERE w.status IN ('called', 'serving')))::int AS busy
      FROM antrian.tickets w
      WHERE w.service_id = t.service_id AND w.service_date = t.service_date
    ) a
    WHERE t.user_id = ${userId} AND t.service_date = ${day}::date
    ORDER BY t.created_at DESC`;
}

export type BoardRow = {
  service_id: number; service_name: string; waiting: number;
  current_code: string | null; counter_name: string | null;
};

/** Layar publik: tanpa data pribadi. */
export function publicBoard() {
  const day = todayWib();
  return db.$queryRaw<BoardRow[]>`
    SELECT s.id AS service_id, s.name AS service_name,
           (SELECT count(*)::int FROM antrian.tickets t
            WHERE t.service_id = s.id AND t.service_date = ${day}::date AND t.status = 'waiting') AS waiting,
           cur.code AS current_code, cur.name AS counter_name
    FROM antrian.services s
    LEFT JOIN LATERAL (
      SELECT t.code, c.name FROM antrian.tickets t
      JOIN antrian.counters c ON c.id = t.counter_id
      WHERE t.service_id = s.id AND t.service_date = ${day}::date AND t.status IN ('called', 'serving')
      ORDER BY t.called_at DESC LIMIT 1
    ) cur ON true
    WHERE s.is_active
    ORDER BY s.code`;
}

// ───────────── Petugas ─────────────

export function callNext(userId: string, counterId: number, serviceId: number) {
  return transaction(async (tx) => {
    await assertRole(tx, userId, "petugas", "admin");
    const counter = Number.isInteger(counterId)
      ? await tx.counter.findFirst({ where: { id: counterId, isActive: true } })
      : null;
    if (!counter) throw new QueueError("Loket tidak aktif");

    const day = todayWib();
    const busy = await tx.ticket.findFirst({
      where: { counterId, serviceDate: dateValue(day), status: { in: ["called", "serving"] } },
    });
    if (busy) throw new QueueError("Selesaikan antrian di loket ini terlebih dahulu");

    // FIFO; SKIP LOCKED mencegah dua petugas memanggil tiket yang sama.
    const [next] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM antrian.tickets
      WHERE service_id = ${serviceId}::int AND service_date = ${day}::date AND status = 'waiting'
      ORDER BY seq LIMIT 1
      FOR UPDATE SKIP LOCKED`;
    if (!next) throw new QueueError("Tidak ada antrian menunggu");

    const ticket = await tx.ticket.update({
      where: { id: next.id },
      data: { status: "called", counterId, servedById: userId, calledAt: new Date(), callCount: 1 },
    });
    await enqueueNotification(tx, ticket.id, "called");
    await notifyNear(tx, serviceId);
    return ticket;
  });
}

export type OfficerTicket = {
  id: string; code: string; status: TicketStatus; callCount: number; name: string; nim: string | null;
};

export type OfficerQueue = { current: OfficerTicket | null; waiting: OfficerTicket[] };

/** Tiket yang sedang ditangani loket dan daftar tunggu layanan hari ini. Khusus staf. */
export async function officerQueue(userId: string, counterId: number, serviceId: number): Promise<OfficerQueue> {
  await assertRole(db, userId, "petugas", "admin");
  const rows = await db.ticket.findMany({
    where: { serviceDate: dateValue(todayWib()), status: { in: ACTIVE } },
    orderBy: { seq: "asc" },
    include: { user: { select: { name: true, nim: true } } },
  });
  const view = ({ id, code, status, callCount, user }: (typeof rows)[number]): OfficerTicket => ({
    id, code, status, callCount, name: user.name, nim: user.nim,
  });
  const current = rows.find((t) => t.counterId === counterId && t.status !== "waiting");
  return {
    current: current ? view(current) : null,
    waiting: rows.filter((t) => t.serviceId === serviceId && t.status === "waiting").map(view),
  };
}

/** action: recall | start | finish | skip */
export function updateTicket(userId: string, ticketId: string, action: string) {
  return transaction(async (tx) => {
    await assertRole(tx, userId, "petugas", "admin");
    await tx.$queryRaw`SELECT 1 FROM antrian.tickets WHERE id = ${ticketId}::uuid FOR UPDATE`;
    const t = await tx.ticket.findUnique({ where: { id: ticketId } });
    if (!t) throw new QueueError("Tiket tidak ditemukan");
    const where = { id: t.id };

    if (action === "recall" && t.status === "called") {
      if (t.callCount >= 3) throw new QueueError("Batas pemanggilan 3 kali sudah tercapai");
      await tx.ticket.update({ where, data: { callCount: t.callCount + 1 } });
      await enqueueNotification(tx, t.id, "called");
    } else if (action === "start" && t.status === "called") {
      await tx.ticket.update({ where, data: { status: "serving", startedAt: new Date() } });
    } else if (action === "finish" && t.status === "serving") {
      await tx.ticket.update({ where, data: { status: "done", finishedAt: new Date() } });
      await enqueueNotification(tx, t.id, "done");
    } else if (action === "skip" && t.status === "called") {
      await tx.ticket.update({ where, data: { status: "skipped", finishedAt: new Date() } });
      await enqueueNotification(tx, t.id, "skipped");
    } else {
      throw new QueueError("Perubahan status tidak valid");
    }
  });
}

/** Data mentah untuk analisis penelitian (waktu tunggu & lama pelayanan). */
export async function reportTickets(userId: string, from: string, to: string): Promise<ReportRow[]> {
  await assertRole(db, userId, "petugas", "admin");
  type Time = Date | null;
  const rows = await db.$queryRaw<
    (Omit<ReportRow, "created_at" | "called_at" | "started_at" | "finished_at"> & {
      created_at: Date; called_at: Time; started_at: Time; finished_at: Time;
    })[]
  >`
    SELECT t.service_date::text AS service_date, t.code, s.name AS service_name, t.status::text AS status,
           t.created_at, t.called_at, t.started_at, t.finished_at,
           round((extract(epoch FROM t.called_at - t.created_at) / 60)::numeric, 2)::float8 AS wait_minutes,
           CASE WHEN t.status = 'done'
                THEN round((extract(epoch FROM t.finished_at - t.started_at) / 60)::numeric, 2)::float8
           END AS service_minutes
    FROM antrian.tickets t JOIN antrian.services s ON s.id = t.service_id
    WHERE t.service_date BETWEEN ${from}::date AND ${to}::date
    ORDER BY t.service_date, t.created_at`;
  const iso = (d: Time) => d?.toISOString() ?? null;
  return rows.map((r) => ({
    ...r,
    created_at: r.created_at.toISOString(),
    called_at: iso(r.called_at),
    started_at: iso(r.started_at),
    finished_at: iso(r.finished_at),
  }));
}

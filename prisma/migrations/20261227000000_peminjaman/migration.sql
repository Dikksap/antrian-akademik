-- Antrian layanan akademik -> peminjaman buku & alat.
-- PERHATIAN: tiket, layanan, loket, pengaturan, dan log notifikasi lama DIHAPUS. Akun tetap ada.

DELETE FROM "antrian"."notifications";
ALTER TABLE "antrian"."notifications"
  DROP CONSTRAINT "notifications_ticket_id_fkey",
  DROP CONSTRAINT "notifications_event_check",
  DROP COLUMN "ticket_id",
  ADD COLUMN "loan_id" UUID NOT NULL;

DROP TABLE "antrian"."tickets", "antrian"."services", "antrian"."counters", "antrian"."settings";
DROP TYPE "antrian"."ticket_status";

ALTER TYPE "antrian"."user_role" RENAME VALUE 'mahasiswa' TO 'siswa';
ALTER TABLE "antrian"."user" RENAME COLUMN "nim" TO "nisn";
ALTER INDEX "antrian"."user_nim_key" RENAME TO "user_nisn_key";
ALTER TABLE "antrian"."user" ADD COLUMN "kelas" TEXT;

CREATE TYPE "antrian"."item_category" AS ENUM ('buku', 'alat');
CREATE TYPE "antrian"."loan_status" AS ENUM ('waiting', 'ready', 'borrowed', 'returned', 'cancelled');

CREATE TABLE "antrian"."items" (
  "id" SERIAL NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" "antrian"."item_category" NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "stock" INTEGER NOT NULL DEFAULT 1,
  "loan_days" INTEGER NOT NULL DEFAULT 7,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "items_stock_check" CHECK ("stock" BETWEEN 0 AND 1000),
  CONSTRAINT "items_loan_days_check" CHECK ("loan_days" BETWEEN 1 AND 60)
);

CREATE TABLE "antrian"."loans" (
  "id" UUID NOT NULL,
  "seq" SERIAL NOT NULL,
  "item_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  "status" "antrian"."loan_status" NOT NULL DEFAULT 'waiting',
  "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ready_at" TIMESTAMPTZ(6),
  "borrowed_at" TIMESTAMPTZ(6),
  "due_date" DATE,
  "returned_at" TIMESTAMPTZ(6),
  "cancelled_at" TIMESTAMPTZ(6),
  "handed_over_by" TEXT,
  "received_by" TEXT,
  CONSTRAINT "loans_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "loans_item_id_fkey" FOREIGN KEY ("item_id")
    REFERENCES "antrian"."items"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "loans_user_id_fkey" FOREIGN KEY ("user_id")
    REFERENCES "antrian"."user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "loans_handed_over_by_fkey" FOREIGN KEY ("handed_over_by")
    REFERENCES "antrian"."user"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "loans_received_by_fkey" FOREIGN KEY ("received_by")
    REFERENCES "antrian"."user"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "items_code_key" ON "antrian"."items"("code");
CREATE INDEX "loans_queue_idx" ON "antrian"."loans"("item_id", "status", "seq");
CREATE INDEX "loans_user_id_idx" ON "antrian"."loans"("user_id");

ALTER TABLE "antrian"."notifications"
  ADD CONSTRAINT "notifications_loan_id_fkey" FOREIGN KEY ("loan_id")
    REFERENCES "antrian"."loans"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "notifications_event_check" CHECK ("event" IN
    ('queued', 'ready', 'borrowed', 'due_soon', 'due_today', 'overdue', 'returned', 'expired'));

-- Ditulis manual: satu murid hanya boleh punya satu pinjaman/antrian aktif per barang.
CREATE UNIQUE INDEX "loans_one_active_per_user"
  ON "antrian"."loans" ("user_id", "item_id")
  WHERE "status" IN ('waiting', 'ready', 'borrowed');

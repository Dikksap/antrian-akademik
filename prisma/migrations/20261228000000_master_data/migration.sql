-- Dua peran (siswa, admin), persetujuan akun, dan master data kategori serta kelas.
-- Tidak menghapus akun, barang, atau pinjaman.

UPDATE "antrian"."user" SET "role" = 'siswa' WHERE "role" = 'petugas';
ALTER TYPE "antrian"."user_role" RENAME TO "user_role_old";
CREATE TYPE "antrian"."user_role" AS ENUM ('siswa', 'admin');
ALTER TABLE "antrian"."user"
  ALTER COLUMN "role" DROP DEFAULT,
  ALTER COLUMN "role" TYPE "antrian"."user_role" USING "role"::text::"antrian"."user_role",
  ALTER COLUMN "role" SET DEFAULT 'siswa';
DROP TYPE "antrian"."user_role_old";

-- Akun yang sudah ada dianggap sudah disetujui.
ALTER TABLE "antrian"."user" ADD COLUMN "approved" BOOLEAN NOT NULL DEFAULT false;
UPDATE "antrian"."user" SET "approved" = true;

CREATE TABLE "antrian"."categories" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "categories_name_key" ON "antrian"."categories"("name");
INSERT INTO "antrian"."categories" ("name") VALUES ('Buku'), ('Alat');

ALTER TABLE "antrian"."items" ADD COLUMN "category_id" INTEGER;
UPDATE "antrian"."items" i SET "category_id" = c."id"
  FROM "antrian"."categories" c WHERE lower(c."name") = i."category"::text;
ALTER TABLE "antrian"."items"
  ALTER COLUMN "category_id" SET NOT NULL,
  DROP COLUMN "category",
  ADD CONSTRAINT "items_category_id_fkey" FOREIGN KEY ("category_id")
    REFERENCES "antrian"."categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
DROP TYPE "antrian"."item_category";

CREATE TABLE "antrian"."classes" (
  "name" TEXT NOT NULL,
  CONSTRAINT "classes_pkey" PRIMARY KEY ("name")
);
INSERT INTO "antrian"."classes" ("name") VALUES ('1'), ('2'), ('3'), ('4'), ('5'), ('6');
UPDATE "antrian"."user" SET "kelas" = NULLIF(btrim("kelas"), '');
INSERT INTO "antrian"."classes" ("name")
  SELECT DISTINCT "kelas" FROM "antrian"."user" WHERE "kelas" IS NOT NULL
  ON CONFLICT DO NOTHING;
ALTER TABLE "antrian"."user" ADD CONSTRAINT "user_kelas_fkey" FOREIGN KEY ("kelas")
  REFERENCES "antrian"."classes"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

/** URL untuk migrasi. Skema dipaksa `antrian` agar tabel riwayat migrasi tidak masuk `public`. */
function migrationUrl() {
  const raw = process.env.DIRECT_URL;
  if (!raw) return ""; // `prisma generate` tidak butuh database (mis. saat build di Vercel)
  const url = new URL(raw);
  url.searchParams.set("schema", "antrian");
  return url.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: migrationUrl() },
});

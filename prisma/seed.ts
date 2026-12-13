// Data awal. Aman dijalankan berulang: baris yang sudah ada tidak ditimpa.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL }),
});

const services = [
  { code: "A", name: "Surat Akademik", avgMinutes: 10 },
  { code: "B", name: "Administrasi KRS", avgMinutes: 15 },
  { code: "C", name: "Kelulusan dan Wisuda", avgMinutes: 15 },
  { code: "D", name: "Informasi Akademik", avgMinutes: 5 },
];

await db.setting.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
await db.service.createMany({ data: services, skipDuplicates: true });
await db.counter.createMany({ data: [{ name: "Loket 1" }, { name: "Loket 2" }], skipDuplicates: true });
await db.$disconnect();
console.log("Data awal siap.");

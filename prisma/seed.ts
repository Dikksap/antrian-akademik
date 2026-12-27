// Data awal. Aman dijalankan berulang: baris yang sudah ada tidak ditimpa.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL }),
});

// Contoh katalog; ubah lewat panel admin.
const category = async (name: string) =>
  (await db.category.upsert({ where: { name }, update: {}, create: { name } })).id;
const buku = await category("Buku");
const alat = await category("Alat");
await db.item.createMany({
  data: [
    { code: "BK-001", name: "Atlas Indonesia", categoryId: buku, stock: 5 },
    { code: "BK-002", name: "Kamus Bahasa Indonesia", categoryId: buku, stock: 3 },
    { code: "BK-003", name: "Ensiklopedia Anak", categoryId: buku, stock: 2 },
    { code: "AL-001", name: "Proyektor", categoryId: alat, stock: 1, loanDays: 1 },
    { code: "AL-002", name: "Globe", categoryId: alat, stock: 2, loanDays: 3 },
    { code: "AL-003", name: "Bola Voli", categoryId: alat, stock: 4, loanDays: 1 },
  ],
  skipDuplicates: true,
});
await db.$disconnect();
console.log("Data awal siap.");

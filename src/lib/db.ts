import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// Sesi database wajib UTC: adapter Prisma mengirim waktu UTC tanpa penanda zona, sehingga zona
// server lain menggeser semua `timestamptz`.
const create = () =>
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, options: "-c TimeZone=UTC" }),
  });

// Satu instance saja; hot reload di mode dev tidak boleh membuat pool baru terus-menerus.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof create> };
export const db = globalForPrisma.prisma ?? create();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

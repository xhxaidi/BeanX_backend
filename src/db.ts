// Prisma client singleton. Prisma 7's `prisma-client` generator uses a driver adapter — we
// use @prisma/adapter-pg over DATABASE_URL. Reused across the app so we don't open a new pool
// per import. Bun auto-loads .env.
import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

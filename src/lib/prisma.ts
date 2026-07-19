import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (url) {
    try {
      // Use Neon adapter when database is available
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { Pool } = require("@neondatabase/serverless");
      const { PrismaNeon } = require("@prisma/adapter-neon");
      const pool = new Pool({ connectionString: url });
      const adapter = new PrismaNeon(pool);
      return new PrismaClient({ adapter });
    } catch {
      // fall through to default
    }
  }
  return new PrismaClient();
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
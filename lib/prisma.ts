import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { Prisma } from "@prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: "file:./prisma/dev.db",
});

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
};

console.log(
  "Prisma models:",
  Prisma.dmmf.datamodel.models.map((m) => m.name).join(", ")
);

import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  }),
});

export async function GET() {
  const categories = await prisma.category.findMany({
    where: { userId: 1 },
    orderBy: { name: "asc" },
  });

  return new Response(JSON.stringify(categories), {
    headers: { "Content-Type": "application/json" },
  });
}

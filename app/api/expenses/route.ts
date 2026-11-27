import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  }),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId");
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);

  const skip = (page - 1) * limit;

  const where : { userId: number; categoryId?: number } = { userId: 1};
  if (categoryId) {
    where.categoryId = parseInt(categoryId, 10);
  }

  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: { category: true },
      orderBy: { date: "desc" },
      skip,
      take: limit,
    }),
    prisma.expense.count({ where }),
  ]);

  return new Response(
    JSON.stringify({
      data: expenses,
      pagination: { page, limit, total },
    }),
    { headers: { "Content-Type": "application/json" } }
  );
}

export async function POST(request: Request) {
  const body = await request.json();
  const { amount, description, categoryId, date } = body;

  if (!amount || typeof amount !== "number" || !categoryId) {
    return new Response(JSON.stringify({ error: "amount (number) и categoryId обязательны" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const expense = await prisma.expense.create({
    data: {
      userId: 1,
      amount,
      description: description || null,
      categoryId: parseInt(String(categoryId), 10),
      date: date ? new Date(date) : new Date(),
    },
  });

  return new Response(JSON.stringify(expense), {
    status: 201,
    headers: { "Content-Type": "application/json" },
  });
}

import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  }),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  const expense = await prisma.expense.findUnique({
    where: { id: parseInt(id, 10) },
    include: { category: true },
  });

  if (!expense || expense.userId !== 1) {
    return new Response(JSON.stringify({ error: "Расход не найден" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify(expense), {
    headers: { "Content-Type": "application/json" },
  });
}

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.expense.findUnique({
    where: { id: parseInt(id, 10) },
  });

  if (!existing || existing.userId !== 1) {
    return new Response(JSON.stringify({ error: "Расход не найден" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const data: Record<string, unknown> = {};
  if (body.amount !== undefined) data.amount = body.amount;
  if (body.description !== undefined) data.description = body.description || null;
  if (body.categoryId !== undefined) data.categoryId = parseInt(String(body.categoryId), 10);
  if (body.date !== undefined) data.date = new Date(body.date);

  if (Object.keys(data).length === 0) {
    return new Response(JSON.stringify({ error: "Нет полей для изменения" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const expense = await prisma.expense.update({
    where: { id: existing.id },
    data,
    include: { category: true },
  });

  return new Response(JSON.stringify(expense), {
    headers: { "Content-Type": "application/json" },
  });
}

export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params;

  const existing = await prisma.expense.findUnique({
    where: { id: parseInt(id, 10) },
  });

  if (!existing || existing.userId !== 1) {
    return new Response(JSON.stringify({ error: "Расход не найден" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  await prisma.expense.delete({ where: { id: existing.id } });

  return new Response(JSON.stringify({ ok: true, id: existing.id }), {
    headers: { "Content-Type": "application/json" },
  });
}

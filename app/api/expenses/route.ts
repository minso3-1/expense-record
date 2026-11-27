import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

export async function GET(request: Request) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const where: Prisma.ExpenseWhereInput = { userId };

  // фильтр по категории
  const categoryId = searchParams.get("categoryId");
  if (categoryId) {
    const id = Number(categoryId);
    if (Number.isInteger(id)) {
      where.categoryId = id;
    }
  }

  // фильтр по диапазону дат
  const dateFilter: Prisma.DateTimeFilter = {};
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) {
      dateFilter.gte = d; // >= начала дня
    }
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999); // включаем весь день «до»
      dateFilter.lte = d;
    }
  }
  if (dateFilter.gte || dateFilter.lte) {
    where.date = dateFilter;
  }

  const expenses = await prisma.expense.findMany({
    where,
    include: { category: true },
    orderBy: { date: "desc" },
  });

  return NextResponse.json({
    data: expenses,
    filters: { categoryId, from, to },
    pagination: { page: 1, limit: expenses.length, total: expenses.length },
  });
}

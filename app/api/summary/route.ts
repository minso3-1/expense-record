import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

export async function GET(request: Request) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const monthWhere = { userId, date: { gte: monthStart, lt: monthEnd } };

  const [monthByCategory, monthTotal, allTotal] = await Promise.all([
    prisma.expense.groupBy({
      by: ["categoryId"],
      where: monthWhere,
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({ where: monthWhere, _sum: { amount: true } }),
    prisma.expense.aggregate({ where: { userId }, _sum: { amount: true } }),
  ]);

  const categories = await prisma.category.findMany({ where: { userId } });
  const nameById = new Map(categories.map((c) => [c.id, c.name]));

  return NextResponse.json({
    month: {
      total: monthTotal._sum.amount ?? 0,
      byCategory: monthByCategory
        .map((g) => ({
          name: nameById.get(g.categoryId) ?? "Без категории",
          total: g._sum.amount ?? 0,
        }))
        .sort((a, b) => b.total - a.total),
    },
    all: { total: allTotal._sum.amount ?? 0 },
  });
}

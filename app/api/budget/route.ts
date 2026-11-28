import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

function currentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export async function GET(request: Request) {
  const userId = getSessionUserId(request);

  if (userId === null) {
    return Response.json({ error: "Не авторизован" }, { status: 401 });
  }

  const month = currentMonth();

  const budget = await prisma.budget.findUnique({
    where: { userId_month: { userId, month } },
  });

  return Response.json({ data: { month, amount: budget?.amount ?? null } });
}

export async function PUT(request: Request) {
  const userId = getSessionUserId(request);

  if (userId === null) {
    return Response.json({ error: "Не авторизован" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Ожидается JSON" }, { status: 400 });
  }

  const { month, amount } = (body ?? {}) as {
    month?: unknown;
    amount?: unknown;
  };

  if (typeof month !== "string" || !/^\d{4}-\d{2}$/.test(month)) {
    return Response.json({ error: "Нужен месяц в формате YYYY-MM" }, { status: 400 });
  }

  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return Response.json({ error: "Нужна сумма больше нуля" }, { status: 400 });
  }

  const budget = await prisma.budget.upsert({
    where: { userId_month: { userId, month } },
    update: { amount: value },
    create: { userId, month, amount: value },
  });

  return Response.json({ data: { month, amount: budget.amount } });
}

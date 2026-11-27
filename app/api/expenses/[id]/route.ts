import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const { id } = await params;
  const expenseId = parseInt(id, 10);
  if (Number.isNaN(expenseId)) {
    return NextResponse.json({ error: "Некорректный id" }, { status: 400 });
  }

  const expense = await prisma.expense.findFirst({
    where: { id: expenseId, userId },
    include: { category: true },
  });

  if (!expense) {
    return NextResponse.json({ error: "Расход не найден" }, { status: 404 });
  }

  return NextResponse.json(expense);
}

export async function PUT(request: Request, { params }: Params) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const { id } = await params;
  const expenseId = parseInt(id, 10);
  if (Number.isNaN(expenseId)) {
    return NextResponse.json({ error: "Некорректный id" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const data: Record<string, unknown> = {};

  if (body?.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { code: "INVALID_AMOUNT", error: "Сумма должна быть числом больше нуля" },
        { status: 400 },
      );
    }
    data.amount = amount;
  }

  if (body?.description !== undefined) {
    data.description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : null;
  }

  if (body?.date !== undefined) {
    const parsed = new Date(body.date);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(
        { code: "INVALID_DATE", error: "Некорректная дата" },
        { status: 400 },
      );
    }
    data.date = parsed;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Нет полей для обновления" }, { status: 400 });
  }

  try {
    const expense = await prisma.expense.update({
      where: { id: expenseId },
      data,
      include: { category: true },
    });
    if (expense.userId !== userId) {
      return NextResponse.json({ error: "Расход не найден" }, { status: 404 });
    }
    return NextResponse.json(expense);
  } catch {
    return NextResponse.json({ error: "Расход не найден" }, { status: 404 });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const { id } = await params;
  const expenseId = parseInt(id, 10);
  if (Number.isNaN(expenseId)) {
    return NextResponse.json({ error: "Некорректный id" }, { status: 400 });
  }

  const deleted = await prisma.expense.deleteMany({
    where: { id: expenseId, userId },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Расход не найден" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

export async function GET(request: Request) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(categories);
}

export async function POST(request: Request) {
  const userId = getSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name) {
    return NextResponse.json(
      { code: "EMPTY_NAME", error: "Введите название категории" },
      { status: 400 },
    );
  }

  const existing = await prisma.category.findFirst({
    where: { userId, name },
  });
  if (existing) {
    return NextResponse.json(
      { code: "NAME_TAKEN", error: "Категория с таким названием уже есть" },
      { status: 409 },
    );
  }

  try {
    const category = await prisma.category.create({
      data: { userId, name },
    });
    return NextResponse.json(category, { status: 201 });
  } catch {
    return NextResponse.json(
      { code: "NAME_TAKEN", error: "Категория с таким названием уже есть" },
      { status: 409 },
    );
  }
}

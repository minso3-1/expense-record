import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email.includes("@") || password.length < 8) {
    return NextResponse.json(
      { error: "Нужен корректный email и пароль от 8 символов" },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Пользователь уже существует" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ 
    data: { email, password: passwordHash },
  });

  const cookie = createSessionCookie(user.id);
  const res = NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
}

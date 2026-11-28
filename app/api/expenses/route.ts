import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionUserId } from '@/lib/session'

// Список расходов (с фильтрами: categoryId, from, to)
export async function GET(req: NextRequest) {
  const userId = getSessionUserId(req)
  if (!userId) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const categoryId = searchParams.get('categoryId')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const dateFilter: any = {}
  if (from) dateFilter.gte = new Date(`${from}T00:00:00`)
  if (to) dateFilter.lte = new Date(`${to}T23:59:59.999`)

  const expenses = await prisma.expense.findMany({
    where: {
      userId,
      ...(categoryId ? { categoryId: Number(categoryId) } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
    },
    include: { category: true },
    orderBy: { date: 'desc' },
  })

  return NextResponse.json(expenses)
}

// Создать расход
export async function POST(req: NextRequest) {
  const userId = getSessionUserId(req)
  if (!userId) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  try {
    const body = await req.json()

    if (!body.amount || Number(body.amount) <= 0) {
      return NextResponse.json({ error: 'Введите сумму больше нуля' }, { status: 422 })
    }
    if (!body.categoryId) {
      return NextResponse.json({ error: 'Выберите категорию' }, { status: 422 })
    }

    // категория должна принадлежать этому пользователю
    const category = await prisma.category.findFirst({
      where: { id: Number(body.categoryId), userId },
    })
    if (!category) {
      return NextResponse.json({ error: 'Категория не найдена' }, { status: 404 })
    }

    const expense = await prisma.expense.create({
      data: {
        amount: Number(body.amount),
        description: body.description ? String(body.description).trim() : null,
        categoryId: Number(body.categoryId),
        date: body.date ? new Date(body.date) : new Date(),
        userId,
      },
      include: { category: true },
    })

    return NextResponse.json(expense, { status: 201 })
  } catch (err: any) {
    console.error('Ошибка при создании расхода:', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

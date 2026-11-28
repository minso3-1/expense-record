import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionUserId } from '@/lib/session'

type Params = { params: Promise<{ id: string }> }

// Удалить расход
export async function DELETE(req: NextRequest, { params }: Params) {
  const userId = getSessionUserId(req)
  if (!userId) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params

  const expense = await prisma.expense.findFirst({
    where: { id: Number(id), userId },
  })
  if (!expense) return NextResponse.json({ error: 'Расход не найден' }, { status: 404 })

  await prisma.expense.delete({ where: { id: expense.id } })
  return NextResponse.json({ ok: true })
}

// Обновить расход
export async function PUT(req: NextRequest, { params }: Params) {
  const userId = getSessionUserId(req)
  if (!userId) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params

  try {
    const body = await req.json()

    const existing = await prisma.expense.findFirst({
      where: { id: Number(id), userId },
    })
    if (!existing) return NextResponse.json({ error: 'Расход не найден' }, { status: 404 })

    if (!body.amount || Number(body.amount) <= 0) {
      return NextResponse.json({ error: 'Введите сумму больше нуля' }, { status: 422 })
    }
    if (!body.categoryId) {
      return NextResponse.json({ error: 'Выберите категорию' }, { status: 422 })
    }

    const expense = await prisma.expense.update({
      where: { id: existing.id },
      data: {
        amount: Number(body.amount),
        description: body.description ? String(body.description).trim() : null,
        categoryId: Number(body.categoryId),
        date: body.date ? new Date(body.date) : existing.date,
      },
      include: { category: true },
    })

    return NextResponse.json(expense)
  } catch (err: any) {
    console.error('Ошибка при обновлении расхода:', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

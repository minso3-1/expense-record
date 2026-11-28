import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionUserId } from '@/lib/session'

// Получить список категорий
export async function GET(req: NextRequest) {
  const userId = getSessionUserId(req)
  if (!userId) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json(categories)
}

// Создать новую категорию
export async function POST(req: NextRequest) {
  const userId = getSessionUserId(req)
  if (!userId) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  try {
    const body = await req.json()
    if (!body.name || body.name.trim() === '') {
      return NextResponse.json({ error: 'Введите название категории' }, { status: 422 })
    }

    const category = await prisma.category.create({
      data: {
        name: body.name.trim(),
        userId,
      },
    })
    return NextResponse.json(category, { status: 201 })
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return NextResponse.json({ error: 'Такая категория уже есть' }, { status: 409 })
    }
    console.error('Ошибка при создании категории:', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

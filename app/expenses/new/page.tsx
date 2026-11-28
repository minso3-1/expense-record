import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUserId } from '@/lib/session'
import { prisma } from '@/lib/prisma'

async function createExpense(formData: FormData) {
  'use server'

  const userId = await getCurrentUserId()
  if (!userId) redirect('/login')

  const amount = Number(formData.get('amount'))
  const categoryId = Number(formData.get('categoryId'))
  const date = formData.get('date') as string
  const description = (formData.get('description') as string).trim()

  if (!amount || amount <= 0 || !categoryId || !date) return

  await prisma.expense.create({
    data: {
      amount,
      date: new Date(`${date}T12:00:00`),
      description: description || null,
      categoryId,
      userId,
    },
  })

  redirect('/expenses')
}

export default async function NewExpensePage() {
  const userId = await getCurrentUserId()
  if (!userId) redirect('/login')

  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
  })

  return (
    <>
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/dashboard" className="font-bold text-lg text-gray-900">
            Учёт расходов
          </Link>
          <Link href="/expenses" className="text-gray-700 hover:text-gray-900 font-medium text-sm">
            ← Назад к расходам
          </Link>
        </div>
      </nav>

      <main className="max-w-lg mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-white mb-6">Новый расход</h1>

        <form action={createExpense} className="bg-white rounded-xl shadow-md p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Сумма</label>
            <input
              type="number"
              name="amount"
              step="0.01"
              min="0.01"
              required
              className="w-full border border-gray-300 rounded-lg p-2 text-gray-900"
              placeholder="Например, 450"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Категория</label>
            <select
              name="categoryId"
              required
              className="w-full border border-gray-300 rounded-lg p-2 text-gray-900 bg-white"
            >
              <option value="">Выбери категорию</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Дата</label>
            <input
              type="date"
              name="date"
              required
              className="w-full border border-gray-300 rounded-lg p-2 text-gray-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Описание (необязательно)
            </label>
            <input
              type="text"
              name="description"
              className="w-full border border-gray-300 rounded-lg p-2 text-gray-900"
              placeholder="Например, хлеб и молоко"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
            >
              Сохранить
            </button>
            <Link
              href="/expenses"
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 font-medium"
            >
              Отмена
            </Link>
          </div>
        </form>

        {categories.length === 0 && (
          <p className="mt-4 text-white text-sm bg-white/20 p-4 rounded-lg">
            У тебя пока нет категорий — сначала создай хотя бы одну на странице «Категории».
          </p>
        )}
      </main>
    </>
  )
}

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUserId } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import Navbar from '@/components/Navbar'
import DeleteExpenseButton from '@/components/DeleteExpenseButton'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string; from?: string; to?: string }>
}) {
  const userId = await getCurrentUserId()
  if (!userId) redirect('/login')

  const { categoryId, from, to } = await searchParams

  const dateFilter: any = {}
  if (from) dateFilter.gte = new Date(`${from}T00:00:00`)
  if (to) dateFilter.lte = new Date(`${to}T23:59:59.999`)

  const where = {
    userId,
    ...(categoryId ? { categoryId: Number(categoryId) } : {}),
    ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
  }

  const [user, expenses, categories] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    }),
    prisma.expense.findMany({
      where,
      include: { category: true },
      orderBy: { date: 'desc' },
      take: 50,
    }),
    prisma.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    }),
  ])

  const total = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-2 text-gray-900">
          Привет, {user ? user.email.split('@')[0] : 'друг'}!
        </h1>
        <p className="text-gray-700 font-medium mb-6 text-lg">
          Расходов: {expenses.length} · на сумму {total.toFixed(2)} ₽
        </p>

        <div className="flex gap-3 mb-6">
          <Link
            href="/expenses/new"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 font-medium"
          >
            Добавить расход
          </Link>
          <Link
            href="/expenses"
            className="bg-gray-100 text-gray-900 px-4 py-2 rounded hover:bg-gray-200 font-medium"
          >
            Все расходы
          </Link>
        </div>

        {/* Фильтры */}
        <form
          method="GET"
          className="flex flex-wrap gap-2 mb-6 p-4 bg-white border border-gray-200 rounded-lg shadow-sm"
        >
          <select
            name="categoryId"
            defaultValue={categoryId || ''}
            className="border border-gray-300 p-2 rounded text-gray-900"
          >
            <option value="">Все категории</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            type="date"
            name="from"
            defaultValue={from || ''}
            className="border border-gray-300 p-2 rounded text-gray-900"
          />
          <input
            type="date"
            name="to"
            defaultValue={to || ''}
            className="border border-gray-300 p-2 rounded text-gray-900"
          />
          <button
            type="submit"
            className="bg-gray-800 text-white px-4 py-2 rounded hover:bg-gray-900"
          >
            Применить
          </button>
          <Link href="/dashboard" className="text-sm text-gray-600 self-center hover:underline">
            Сбросить
          </Link>
        </form>

        {expenses.length === 0 ? (
          <p className="text-gray-600 text-lg">Расходов не найдено.</p>
        ) : (
          <ul className="space-y-3">
            {expenses.map((e) => (
              <li
                key={e.id}
                className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm flex justify-between items-center"
              >
                <div>
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-gray-900 font-semibold text-lg">{e.category.name}</span>
                    <span className="text-xl font-bold text-rose-800">{e.amount.toFixed(2)} ₽</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {new Date(e.date).toLocaleDateString('ru-RU')}
                    {e.description && ` · ${e.description}`}
                  </div>
                </div>
                <div className="flex gap-3">
                  <Link
                    href={`/expenses/${e.id}/edit`}
                    className="px-3 py-1 text-sm font-medium text-blue-600 bg-blue-50 rounded hover:bg-blue-100"
                  >
                    Редактировать
                  </Link>
                  <DeleteExpenseButton id={e.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUserId } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import Navbar from '@/components/Navbar'
import DeleteExpenseButton from '@/components/DeleteExpenseButton'

export default async function ExpensesPage({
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

  const [expenses, categories] = await Promise.all([
    prisma.expense.findMany({
      where: {
        userId,
        ...(categoryId ? { categoryId: Number(categoryId) } : {}),
        ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      },
      include: { category: true },
      orderBy: { date: 'desc' },
    }),
    prisma.category.findMany({ where: { userId }, orderBy: { name: 'asc' } }),
  ])

  const total = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Мои расходы</h1>
            <p className="text-gray-500 mt-1">
              Найдено: {expenses.length} · на сумму {total.toFixed(2)} ₽
            </p>
          </div>
          <Link
            href="/expenses/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium shadow-sm"
          >
            + Добавить расход
          </Link>
        </div>

        {/* Фильтры */}
        <form
          method="GET"
          className="flex flex-wrap items-center gap-3 mb-8 p-4 bg-white border border-gray-200 rounded-xl shadow-sm"
        >
          <select
            name="categoryId"
            defaultValue={categoryId || ''}
            className="border border-gray-300 p-2 rounded-lg text-gray-900 bg-white"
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
            className="border border-gray-300 p-2 rounded-lg text-gray-900"
          />
          <span className="text-gray-400">—</span>
          <input
            type="date"
            name="to"
            defaultValue={to || ''}
            className="border border-gray-300 p-2 rounded-lg text-gray-900"
          />
          <button
            type="submit"
            className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-900"
          >
            Применить
          </button>
          <Link href="/expenses" className="text-sm text-gray-500 hover:text-gray-800 hover:underline">
            Сбросить
          </Link>
        </form>

        {/* Список карточек */}
        {expenses.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <p className="text-gray-500 text-lg">Расходов не найдено</p>
            <p className="text-gray-400 mt-1">Измените фильтры или добавьте новый расход</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {expenses.map((e) => (
              <div
                key={e.id}
                className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex items-start justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="min-w-0">
                  <span className="inline-block text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full mb-2">
                    {e.category.name}
                  </span>
                  <p className="text-gray-800 font-medium truncate">
                    {e.description || 'Без описания'}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(e.date).toLocaleDateString('ru-RU')}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl font-bold text-rose-700">
                    {e.amount.toFixed(2)} ₽
                  </span>
                  <div className="mt-2 flex gap-2 justify-end">
                    <Link
                      href={`/expenses/${e.id}/edit`}
                      className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium"
                    >
                      Редактировать
                    </Link>
                    <DeleteExpenseButton id={e.id} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  )
}

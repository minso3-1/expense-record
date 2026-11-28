import { notFound, redirect } from 'next/navigation'
import { getCurrentUserId } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import Navbar from '@/components/Navbar'
import EditExpenseForm from '@/components/EditExpenseForm'

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const userId = await getCurrentUserId()
  if (!userId) redirect('/login')

  const { id } = await params

  const [expense, categories] = await Promise.all([
    prisma.expense.findFirst({
      where: { id: Number(id), userId },
      include: { category: true },
    }),
    prisma.category.findMany({ where: { userId }, orderBy: { name: 'asc' } }),
  ])

  if (!expense) notFound()

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-6 text-gray-900">Редактировать расход</h1>
        <EditExpenseForm
          expense={{
            id: expense.id,
            amount: expense.amount,
            description: expense.description,
            categoryId: expense.categoryId,
            date: expense.date.toISOString(),
          }}
          categories={categories}
        />
      </main>
    </>
  )
}

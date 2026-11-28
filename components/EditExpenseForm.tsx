'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Category = { id: number; name: string }
type Expense = {
  id: number
  amount: number
  description: string | null
  categoryId: number
  date: string
}

export default function EditExpenseForm({
  expense,
  categories,
}: {
  expense: Expense
  categories: Category[]
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSaving(true)

    const form = new FormData(e.currentTarget)
    const body = {
      amount: Number(form.get('amount')),
      description: form.get('description') || null,
      categoryId: Number(form.get('categoryId')),
      date: form.get('date') || new Date().toISOString(),
    }

    try {
      const res = await fetch(`/api/expenses/${expense.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || `Ошибка сервера: ${res.status}`)
        setSaving(false)
        return
      }

      router.push('/expenses')
      router.refresh()
    } catch {
      setError('Ошибка сети — сервер недоступен')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      {error && (
        <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-900">Сумма</label>
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0.01"
          required
          defaultValue={expense.amount}
          className="w-full border border-gray-300 p-2 rounded text-gray-900"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-900">Категория</label>
        <select
          name="categoryId"
          required
          defaultValue={expense.categoryId}
          className="w-full border border-gray-300 p-2 rounded text-gray-900"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-900">Описание (необязательно)</label>
        <input
          name="description"
          type="text"
          defaultValue={expense.description || ''}
          className="w-full border border-gray-300 p-2 rounded text-gray-900"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-900">Дата</label>
        <input
          name="date"
          type="date"
          defaultValue={new Date(expense.date).toISOString().slice(0, 10)}
          className="w-full border border-gray-300 p-2 rounded text-gray-900"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50 font-medium"
      >
        {saving ? 'Сохраняю...' : 'Сохранить изменения'}
      </button>
    </form>
  )
}

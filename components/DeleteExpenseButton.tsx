'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function DeleteExpenseButton({ id }: { id: number }) {
  const router = useRouter()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!confirm('Удалить этот расход?')) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        alert('Не удалось удалить расход')
        setDeleting(false)
        return
      }
      router.refresh() // перезагружает данные страницы без полной перезагрузки
    } catch {
      alert('Ошибка сети')
      setDeleting(false)
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={deleting}
      className="px-3 py-1 text-sm font-medium text-rose-600 bg-rose-50 rounded hover:bg-rose-100 disabled:opacity-50"
    >
      {deleting ? 'Удаляю...' : 'Удалить'}
    </button>
  )
}

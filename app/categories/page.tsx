'use client'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([])
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  async function loadCategories() {
    const res = await fetch('/api/categories')
    setCategories(await res.json())
  }

  useEffect(() => { loadCategories() }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setError(j.error || 'Ошибка')
      return
    }
    setName('')
    loadCategories()
  }

  return (
    <>
      <Navbar />
      <div className="max-w-2xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4 text-gray-900">Мои категории</h1>
        <form onSubmit={handleSubmit} className="flex gap-2 mb-6">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Название" required className="flex-1 border p-2 rounded text-gray-900" />
          <button type="submit" className="bg-blue-600 text-white px-4 rounded">Добавить</button>
        </form>
        {error && <p className="text-rose-600 mb-4">{error}</p>}
        <ul className="space-y-2">
          {categories.map(c => <li key={c.id} className="bg-white p-3 border rounded text-gray-900">{c.name}</li>)}
        </ul>
      </div>
    </>
  )
}
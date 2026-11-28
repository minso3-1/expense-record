import Link from 'next/link'

export default function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/dashboard" className="font-bold text-lg text-gray-900">
          Учёт расходов
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/dashboard" className="text-gray-700 hover:text-gray-900 font-medium">
            Дашборд
          </Link>
          <Link href="/expenses/new" className="text-gray-700 hover:text-gray-900 font-medium">
            Добавить расход
          </Link>
          <Link href="/categories" className="text-gray-700 hover:text-gray-900 font-medium">
            Категории
          </Link>
          <form action="/api/auth/logout" method="POST">
            <button type="submit" className="text-rose-600 hover:text-rose-800 font-medium">
              Выход
            </button>
          </form>
        </div>
      </div>
    </nav>
  )
}

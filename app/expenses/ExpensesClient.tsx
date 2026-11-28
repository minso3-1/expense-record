"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Category = { id: number; name: string };

type Expense = {
  id: number;
  amount: number;
  description: string;
  categoryId: number;
};

export default function ExpensesClient() {
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/expenses");
      if (res.ok) {
        const data = await res.json();
        setExpenses(Array.isArray(data) ? data : data.expenses ?? []);
      }
    } catch {
      // игнорируем сетевые сбои
    }
  }

  useEffect(() => {
    load();
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(Array.isArray(d) ? d : d.categories ?? []))
      .catch(() => {});
  }, []);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!categoryId) {
      setError("Выбери категорию");
      return;
    }

    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Number(amount),
        description,
        categoryId,
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Что-то пошло не так");
      return;
    }

    setAmount("");
    setDescription("");
    setCategoryId(null);
    load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
  }

  const safeExpenses: Expense[] = Array.isArray(expenses) ? expenses : [];

  const total = safeExpenses.reduce((sum, e) => sum + Number(e?.amount ?? 0), 0);

  return (
    <main className="min-h-screen bg-[#ff69b4] p-6 text-[#18008f]">
      <div className="mx-auto max-w-md">
        <header className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold">Мои расходы</h1>
          <button
            onClick={logout}
            className="rounded-xl bg-[#0036ff] px-3 py-2 text-sm text-white hover:opacity-90"
          >
            Выйти
          </button>
        </header>

        <div className="card mb-4 text-[#18008f]">
          <p className="text-sm">Всего потрачено:</p>
          <p className="text-2xl font-bold">{total} ₽</p>
        </div>

        <form onSubmit={addExpense} className="card mb-4 flex flex-col gap-3 text-[#18008f]">
          <h2 className="font-bold">Новый расход</h2>

          <input
            type="number"
            required
            placeholder="Сумма"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-xl bg-white/90 px-3 py-2 text-[#18008f] placeholder:text-[#18008f]/50"
          />
          <input
            type="text"
            required
            placeholder="Описание"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl bg-white/90 px-3 py-2 text-[#18008f] placeholder:text-[#18008f]/50"
          />

          <p className="text-sm">Категория:</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(c.id)}
                className={
                  categoryId === c.id
                    ? "rounded-full bg-[#0036ff] px-3 py-1 text-sm text-white"
                    : "rounded-full bg-white/90 px-3 py-1 text-sm text-[#18008f]"
                }
              >
                {c.name}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[#0036ff] py-2 text-white hover:opacity-90"
          >
            Добавить
          </button>
          {error && <p className="text-sm text-[#18008f] underline">{error}</p>}
        </form>

        <div className="flex flex-col gap-2">
          {safeExpenses.map((e) => {
            const cat = categories.find((c) => c.id === e.categoryId);
            return (
              <div key={e.id} className="card flex justify-between text-[#18008f]">
                <div>
                  <p className="font-bold">{e.description}</p>
                  <p className="text-sm text-[#18008f]/70">
                    {cat ? cat.name : "Без категории"}
                  </p>
                </div>
                <p className="self-center text-lg font-bold">{e.amount} ₽</p>
              </div>
            );
          })}
          {safeExpenses.length === 0 && (
            <p className="text-center text-[#18008f]/80">
              Пока пусто. Добавь первый расход!
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

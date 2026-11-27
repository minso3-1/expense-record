"use client";

import { useCallback, useEffect, useState } from "react";
import Spinner from "@/components/Spinner";
import EmptyState from "@/components/EmptyState";

type Category = { id: number; name: string };
type Expense = {
  id: number;
  amount: number;
  date: string;
  note: string | null;
  categoryId: number;
  category: { id: number; name: string };
};

const rub = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
});

function toExpenseList(data: unknown): Expense[] {
  if (Array.isArray(data)) return data as Expense[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as Expense[];
    if (Array.isArray(obj.data)) return obj.data as Expense[];
    if (Array.isArray(obj.expenses)) return obj.expenses as Expense[];
    if (Array.isArray(obj.items)) return obj.items as Expense[];
  }
  return [];
}

export default function ExpensesClient() {
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [form, setForm] = useState({
    amount: "",
    categoryId: "",
    date: "",
    note: "",
  });

  useEffect(() => {
    setForm((f) => ({ ...f, date: new Date().toISOString().slice(0, 10) }));
  }, []);

  const load = useCallback(async () => {
    setError(null);
    const params = new URLSearchParams();
    if (categoryId) params.set("categoryId", categoryId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    try {
      const res = await fetch(`/api/expenses?${params.toString()}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      const list = toExpenseList(data);
      // пустой список от обёртки без массива внутри — тоже ошибка формы
      if (!Array.isArray(data) && list.length === 0 && data !== null) {
        const obj = data as Record<string, unknown> | null;
        const hasWrapper =
          obj !== null &&
          (Array.isArray(obj.expenses) || Array.isArray(obj.items));
        if (!hasWrapper) throw new Error();
      }
      setExpenses(list);
    } catch {
      setError("Не удалось загрузить расходы");
    } finally {
      setLoading(false);
    }
  }, [categoryId, from, to]);

  useEffect(() => {
    load();
  }, [load]);

    useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data: unknown) => {
        let list: unknown = data;
        if (data && typeof data === "object" && !Array.isArray(data)) {
          list = (data as Record<string, unknown>).data;
        }
        if (Array.isArray(list)) setCategories(list as Category[]);
      })
      .catch(() => {});
    }, []);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(form.amount),
          categoryId: Number(form.categoryId),
          date: form.date,
          note: form.note || null,
        }),
      });
      if (!res.ok) throw new Error();
      setForm({ ...form, amount: "", note: "" });
      await load();
    } catch {
      setError("Не удалось сохранить расход");
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(id: number) {
    if (!confirm("Удалить расход?")) return;
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    if (res.ok) {
      setExpenses((prev) => (prev ? prev.filter((x) => x.id !== id) : prev));
    } else {
      setError("Не удалось удалить расход");
    }
  }

  const list = expenses ?? [];

  if (loading && expenses === null) return <Spinner />;

  if (error && expenses === null) {
    return <EmptyState title="Что-то пошло не так" text={error} />;
  }

  if (expenses !== null && expenses.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4">
        <EmptyState
          title="Пока нет расходов"
          text="Добавьте первый — он появится здесь"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form
        onSubmit={addExpense}
        className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 p-4"
      >
        <input
          type="number"
          step="0.01"
          min="0"
          required
          placeholder="Сумма"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        />
        <select
          required
          value={form.categoryId}
          onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        >
          <option value="">Категория</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          required
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        />
        <input
          type="text"
          placeholder="Комментарий (необязательно)"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        />
        <button
          type="submit"
          disabled={saving}
          className="col-span-2 rounded-lg bg-neutral-900 py-2 text-white disabled:opacity-50"
        >
          {saving ? "Сохраняю…" : "Добавить расход"}
        </button>
      </form>

      <div className="mb-6 flex flex-wrap gap-3">
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        >
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2"
        />
      </div>

      <ul className="space-y-2">
        {list.map((x) => (
          <li
            key={x.id}
            className="flex items-center justify-between rounded-xl border border-neutral-200 px-4 py-3"
          >
            <div>
              <span className="mr-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs">
                {x.category?.name ?? "—"}
              </span>
              <span className="text-sm text-neutral-500">
                {new Date(x.date).toLocaleDateString("ru-RU")}
              </span>
              {x.note && <p className="text-sm text-neutral-600">{x.note}</p>}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-medium">{rub.format(x.amount)}</span>
              <button
                onClick={() => deleteExpense(x.id)}
                className="text-sm text-red-600 hover:underline"
              >
                Удалить
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Category = { id: number; name: string };
type Expense = {
  id: number;
  amount: number;
  description: string | null;
  date: string;
  categoryId: number;
  category: Category | null;
};
type Summary = {
  month: {
    total: number;
    byCategory: { name: string; total: number }[];
  };
  all: { total: number };
};

const CODE_MESSAGES: Record<string, string> = {
  INVALID_AMOUNT: "Сумма должна быть числом больше нуля",
  CATEGORY_NOT_SELECTED: "Выберите категорию",
  CATEGORY_NOT_FOUND: "Такой категории нет — выберите другую",
  INVALID_DATE: "Некорректная дата",
  EMPTY_NAME: "Введите название категории",
  NAME_TAKEN: "Такая категория уже есть",
  INVALID_REQUEST: "Некорректный запрос",
};

function messageFrom(res: { code?: string; error?: string }) {
  return res.code
    ? CODE_MESSAGES[res.code] ?? res.code
    : res.error ?? "Что-то пошло не так";
}

// сегодняшняя дата в формате YYYY-MM-DD для <input type="date">
function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function ExpensesPage() {
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [date, setDate] = useState(""); // заполняется в useEffect — new Date() нельзя вычислять при пререндере
  const [monthLabel, setMonthLabel] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDate, setEditDate] = useState("");

  // состояния фильтра
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [filterActive, setFilterActive] = useState(false);

  // загрузка данных; фильтры собираются в строку запроса
  async function load(filters?: {
    categoryId?: string;
    from?: string;
    to?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.categoryId) params.set("categoryId", filters.categoryId);
    if (filters?.from) params.set("from", filters.from);
    if (filters?.to) params.set("to", filters.to);
    const query = params.toString();

    const [expRes, catRes, sumRes] = await Promise.all([
      fetch(`/api/expenses${query ? `?${query}` : ""}`),
      fetch("/api/categories"),
      fetch("/api/summary"),
    ]);
    if (expRes.status === 401) {
      router.push("/login");
      return;
    }
    const expData = await expRes.json();
    const catData = await catRes.json();
    setExpenses(expData.data ?? expData);
    setCategories(Array.isArray(catData) ? catData : catData.data ?? []);
    if (sumRes.ok) setSummary(await sumRes.json());
    setLoaded(true);
  }

  useEffect(() => {
    // new Date() доступен только в браузере — заполняем после монтирования
    setDate(today());
    setMonthLabel(
      new Date().toLocaleString("ru-RU", { month: "long", year: "numeric" }),
    );
    load().catch(() => router.push("/login"));
  }, []);

  async function applyFilter() {
    setFilterActive(true);
    await load({
      categoryId: filterCategoryId,
      from: filterFrom,
      to: filterTo,
    });
  }

  async function resetFilter() {
    setFilterCategoryId("");
    setFilterFrom("");
    setFilterTo("");
    setFilterActive(false);
    await load();
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    // проверка суммы до отправки
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError("Сумма должна быть числом больше нуля");
      return;
    }

    // проверка даты до отправки (пустое поле допустимо — сервер поставит текущую)
    if (date && Number.isNaN(new Date(date).getTime())) {
      setError("Некорректная дата");
      return;
    }

    let catId = categoryId;

    // создание новой категории, если введено имя
    if (!catId && newCategory.trim()) {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory.trim() }),
      });
      if (res.ok) {
        const cat = await res.json();
        catId = String(cat.id);
        setCategories((prev) => [...prev, cat]);
      } else {
        const data = await res.json().catch(() => null);
        setError(messageFrom(data ?? {}));
        return;
      }
    }
    if (!catId) {
      setError("Выберите или введите категорию");
      return;
    }

    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: amountNum,
        description: description.trim() || null,
        categoryId: Number(catId),
        date: date || undefined,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data ? messageFrom(data) : "Не удалось добавить расход");
      return;
    }
    setAmount("");
    setDescription("");
    setDate(today());
    // перезагружаем с учётом активного фильтра, чтобы список остался согласованным
    if (filterActive) {
      await applyFilter();
    } else {
      await load();
    }
  }

  function startEdit(e: Expense) {
    setEditingId(e.id);
    setEditAmount(String(e.amount));
    setEditDescription(e.description ?? "");
    // приводим дату к формату YYYY-MM-DD для input type="date"
    setEditDate(new Date(e.date).toISOString().split("T")[0]);
  }

  async function saveEdit(id: number) {
    setError("");

    const amountNum = Number(editAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError("Сумма должна быть числом больше нуля");
      return;
    }

    const res = await fetch(`/api/expenses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: amountNum,
        description: editDescription.trim() || null,
        date: editDate || undefined,
      }),
    });
    if (res.ok) {
      setEditingId(null);
      if (filterActive) {
        await applyFilter();
      } else {
        await load();
      }
    } else {
      const data = await res.json().catch(() => null);
      setError(data ? messageFrom(data) : "Не удалось сохранить изменения");
    }
  }

  async function remove(id: number) {
    await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (!loaded) {
    return (
      <main className="min-h-screen bg-[#ff69b4] p-6 text-[#6969ff]">
        Загрузка…
      </main>
    );
  }

  const inputCls =
    "rounded border-2 border-[#b4ff69] bg-white px-3 py-2 text-[#6969ff] placeholder:text-[#6969ff]";
  const iconBtnCls = "flex items-center gap-1 text-sm text-[#6969ff] underline";
  const cardCls = "mb-6 rounded border-2 border-[#b4ff69] bg-white p-4";
  const headerCls = "mb-2 font-bold text-[#6969ff]";
  const mutedBtnCls = "text-sm text-[#6969ff] opacity-70 underline";

  // сортировка: самые свежие сверху
  const sortedExpenses = [...expenses].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const totalShown = sortedExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <main className="min-h-screen bg-[#ff69b4] p-6 text-[#6969ff]">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold">Мои расходы</h1>
          <button onClick={logout} className={iconBtnCls}>
            <span aria-hidden>↩</span> выйти
          </button>
        </div>

        {summary && (
          <div className={cardCls}>
            <h2 className={headerCls}>Сводка за {monthLabel}</h2>
            <p className="mb-3 text-lg font-semibold">
              Всего за месяц: {summary.month.total} ₽
            </p>

            {summary.month.byCategory.length > 0 && (
              <div className="flex flex-col gap-2">
                {summary.month.byCategory.map((c) => {
                  const pct =
                    summary.month.total > 0
                      ? (c.total / summary.month.total) * 100
                      : 0;
                  return (
                    <div key={c.name}>
                      <div className="mb-0.5 flex justify-between text-sm">
                        <span>{c.name}</span>
                        <span>{c.total} ₽</span>
                      </div>
                      <div className="h-2 w-full rounded bg-[#b4ff69]/40">
                        <div
                          className="h-2 rounded bg-[#6969ff]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Фильтры */}
        <div className={cardCls}>
          <h2 className={headerCls}>Фильтр трат</h2>
          <div className="flex flex-col gap-2">
            <select
              value={filterCategoryId}
              onChange={(ev) => setFilterCategoryId(ev.target.value)}
              className={inputCls}
            >
              <option value="">— любая категория —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <div className="flex flex-1 flex-col">
                <label
                  className="mb-0.5 text-sm text-[#6969ff]"
                  htmlFor="filterFrom"
                >
                  с даты
                </label>
                <input
                  id="filterFrom"
                  type="date"
                  value={filterFrom}
                  onChange={(ev) => setFilterFrom(ev.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="flex flex-1 flex-col">
                <label
                  className="mb-0.5 text-sm text-[#6969ff]"
                  htmlFor="filterTo"
                >
                  по дату
                </label>
                <input
                  id="filterTo"
                  type="date"
                  value={filterTo}
                  onChange={(ev) => setFilterTo(ev.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={applyFilter} className={iconBtnCls}>
                <span aria-hidden>🔍</span> показать
              </button>
              {filterActive && (
                <button onClick={resetFilter} className={mutedBtnCls}>
                  сбросить
                </button>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={addExpense} className="mb-6 flex flex-col gap-2">
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            placeholder="Сумма"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputCls}
          />
          <input
            type="text"
            placeholder="Описание (необязательно)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputCls}
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputCls}
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={inputCls}
          >
            <option value="">— выберите категорию —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {!categoryId && (
            <input
              type="text"
              placeholder="…или введите новую категорию"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className={inputCls}
            />
          )}
          <button
            type="submit"
            className="rounded bg-[#00ffff] py-2 text-[#6969ff]"
          >
            Добавить расход
          </button>
          {error && <p className="text-sm underline">{error}</p>}
        </form>

        {sortedExpenses.length === 0 ? (
          <p className="opacity-70">
            {filterActive
              ? "По фильтру ничего не найдено."
              : "Пока пусто. Добавьте первую трату выше."}
          </p>
        ) : (
          <>
            <p className="mb-2 text-sm opacity-70">
              {filterActive ? "Найдено" : "Всего"}: {sortedExpenses.length}{" "}
              {sortedExpenses.length === 1
                ? "трата"
                : sortedExpenses.length < 5
                  ? "траты"
                  : "трат"}{" "}
              на сумму {totalShown} ₽
            </p>
            <ul className="flex flex-col gap-2">
              {sortedExpenses.map((e) =>
                editingId === e.id ? (
                  <li
                    key={e.id}
                    className="rounded border-2 border-[#b4ff69] bg-white p-3"
                  >
                    <div className="flex flex-col gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={editAmount}
                        onChange={(ev) => setEditAmount(ev.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="text"
                        placeholder="Описание"
                        value={editDescription}
                        onChange={(ev) => setEditDescription(ev.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="date"
                        value={editDate}
                        onChange={(ev) => setEditDate(ev.target.value)}
                        className={inputCls}
                      />
                      <div className="flex gap-3">
                        <button
                          onClick={() => saveEdit(e.id)}
                          className={iconBtnCls}
                        >
                          <span aria-hidden>💾</span> сохранить
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className={mutedBtnCls}
                        >
                          отмена
                        </button>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li
                    key={e.id}
                    className="flex items-center justify-between rounded border-2 border-[#b4ff69] bg-white px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold">{e.amount} ₽</span>
                      {e.description && <span> — {e.description}</span>}
                      {e.category && (
                        <span className="ml-2 text-sm opacity-60">
                          [{e.category.name}]
                        </span>
                      )}
                      <span className="ml-2 text-sm opacity-60">
                        {new Date(e.date).toLocaleDateString("ru-RU")}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => startEdit(e)} className={iconBtnCls}>
                        <span aria-hidden>✎</span> изменить
                      </button>
                      <button onClick={() => remove(e.id)} className={iconBtnCls}>
                        <span aria-hidden>🗑</span> удалить
                      </button>
                    </div>
                  </li>
                ),
              )}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}

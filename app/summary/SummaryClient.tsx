"use client";

import { useEffect, useState } from "react";
import Spinner from "@/components/Spinner";
import EmptyState from "@/components/EmptyState";

type SummaryItem = { categoryId: number; name: string; total: number };
type Summary = { items: SummaryItem[]; total: number };

const rub = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
});

// API может прислать массив или обёртку { data: {...} } — распаковываем
function unwrap(raw: unknown): unknown {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return (raw as Record<string, unknown>).data;
  }
  return raw;
}

export default function SummaryClient() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [hasAnyExpenses, setHasAnyExpenses] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // месяц проставляется после монтирования — иначе Next ругается на new Date()
  const [month, setMonth] = useState("");

  useEffect(() => {
    setMonth(new Date().toISOString().slice(0, 7));
  }, []);

  useEffect(() => {
    if (!month) return; // до монтирования месяц пуст — не дёргаем API
    setLoading(true);
    setError(null);
    fetch(`/api/summary?month=${month}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((raw: unknown) => {
        const payload = unwrap(raw);
        if (!payload || typeof payload !== "object") throw new Error();
        const data = payload as Summary;
        setSummary(data);
        // если и в месяце пусто — проверим, есть ли траты вообще
        if (!data.items || !data.items.length) {
          return fetch("/api/expenses")
            .then((r) => r.json())
            .then((all) => {
              const list = unwrap(all);
              setHasAnyExpenses(Array.isArray(list) && list.length > 0);
            });
        }
        setHasAnyExpenses(true);
      })
      .catch(() => setError("Не удалось загрузить сводку"))
      .finally(() => setLoading(false));
  }, [month]);

  if (loading && summary === null) return <Spinner />;

  if (error && summary === null) {
    return <EmptyState title="Что-то пошло не так" text={error} />;
  }

  // трат нет ни разу — зовём добавить первый расход
  if (!hasAnyExpenses) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <EmptyState
          title="Пока нет расходов"
          text="Добавьте первый — и сводка появится здесь"
        />
      </div>
    );
  }

  // траты есть, но в выбранном месяце — пусто
  if (summary && (!summary.items || summary.items.length === 0)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <EmptyState
          title="В этом месяце пока ничего не потрачено"
          text="Выберите другой месяц или добавьте расход"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <input
        type="month"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
        className="mb-6 rounded-lg border border-neutral-300 px-3 py-2"
      />

      <p className="mb-6 text-2xl font-semibold">
        Итого за месяц: {rub.format(summary!.total)}
      </p>

      <ul className="space-y-3">
        {summary!.items.map((item) => {
          const share = summary!.total
            ? Math.round((item.total / summary!.total) * 100)
            : 0;
          return (
            <li key={item.categoryId}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{item.name}</span>
                <span>
                  {rub.format(item.total)} · {share}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-neutral-100">
                <div
                  className="h-2 rounded-full bg-neutral-800"
                  style={{ width: `${share}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

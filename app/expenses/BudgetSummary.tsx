"use client";

import { useEffect, useState } from "react";

export default function BudgetSummary() {
  const [amount, setAmount] = useState<number | null>(null);
  const [month, setMonth] = useState("");
  const [spent, setSpent] = useState(0);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const budgetRes = await fetch("/api/budget");
        const budgetData = (await budgetRes.json()).data;
        if (cancelled) return;
        setMonth(budgetData.month);
        setAmount(budgetData.amount);

        const expensesRes = await fetch("/api/expenses");
        const list = (await expensesRes.json()).data ?? [];
        const total = list
          .filter((e: { date: string }) => e.date.slice(0, 7) === budgetData.month)
          .reduce((sum: number, e: { amount: number }) => sum + e.amount, 0);
        if (!cancelled) setSpent(total);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function saveBudget() {
    const value = Number(input);
    if (!Number.isFinite(value) || value <= 0) return;

    const res = await fetch("/api/budget", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, amount: value }),
    });
    const json = await res.json();
    if (res.ok) setAmount(json.data.amount);
  }

  if (loading) return <p>Загрузка…</p>;

  const percent = amount ? Math.min((spent / amount) * 100, 100) : 0;
  const over = amount !== null && spent > amount;
  const barColor =
    !amount ? "#e0e0e0" : over ? "#e53935" : percent >= 70 ? "#fbc02d" : "#43a047";

  return (
    <div
      style={{
        border: "1px solid #e0e0e0",
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
      }}
    >
      <h2 style={{ margin: "0 0 12px" }}>Сводка за {month}</h2>

      {amount === null ? (
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Месячный бюджет, ₽"
            type="number"
            min="0"
            style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "1px solid #ccc" }}
          />
          <button
            onClick={saveBudget}
            style={{ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer" }}
          >
            Задать
          </button>
        </div>
      ) : (
        <div>
          <div
            style={{
              height: 14,
              background: "#eee",
              borderRadius: 7,
              overflow: "hidden",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: `${percent}%`,
                height: "100%",
                background: barColor,
                transition: "width 0.3s ease",
              }}
            />
          </div>
          <p style={{ margin: 0 }}>
            Потрачено <strong>{spent.toFixed(2)}</strong> из{" "}
            <strong>{amount.toFixed(2)}</strong> — осталось{" "}
            <strong style={{ color: over ? "#e53935" : "#43a047" }}>
              {(amount - spent).toFixed(2)}
            </strong>
          </p>
        </div>
      )}
    </div>
  );
}

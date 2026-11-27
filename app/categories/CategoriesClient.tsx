"use client";

import { useEffect, useState } from "react";
import Spinner from "@/components/Spinner";
import EmptyState from "@/components/EmptyState";

type Category = { id: number; name: string };

export default function CategoriesClient() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setCategories)
      .catch(() => setError("Не удалось загрузить категории"))
      .finally(() => setLoading(false));
  }, []);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    if (res.ok) {
      const created = await res.json();
      setCategories((prev) => (prev ? [...prev, created] : [created]));
      setName("");
    } else {
      setError("Не удалось создать категорию");
    }
  }

  async function deleteCategory(id: number) {
    if (!confirm("Удалить категорию?")) return;
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCategories((prev) => (prev ? prev.filter((c) => c.id !== id) : prev));
    } else {
      setError("Не удалось удалить категорию — возможно, к ней привязаны расходы");
    }
  }

  if (loading && categories === null) return <Spinner />;
  if (error && categories === null) {
    return <EmptyState title="Что-то пошло не так" text={error} />;
  }
  if (categories !== null && categories.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <EmptyState
          title="Категорий пока нет"
          text="Создайте первую — например, «Продукты»"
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

      <form onSubmit={addCategory} className="mb-6 flex gap-3">
        <input
          type="text"
          required
          placeholder="Название категории"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-lg border border-neutral-300 px-3 py-2"
        />
        <button
          type="submit"
          className="rounded-lg bg-neutral-900 px-6 py-2 text-white"
        >
          Добавить
        </button>
      </form>

      <ul className="space-y-2">
        {categories?.map((c) => (
          <li
            key={c.id}
            className="flex items-center justify-between rounded-xl border border-neutral-200 px-4 py-3"
          >
            <span>{c.name}</span>
            <button
              onClick={() => deleteCategory(c.id)}
              className="text-sm text-red-600 hover:underline"
            >
              Удалить
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

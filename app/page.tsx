"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Пароль должен быть не короче 8 символов");
      return;
    }

    setBusy(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Что-то пошло не так");
        return;
      }
      router.push("/expenses");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#caff0a] p-6 text-[#441986]">
      <div className="mx-auto max-w-sm">
        <h1 className="mb-4 text-xl font-bold">
          {mode === "login" ? "Вход" : "Регистрация"}
        </h1>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-[#441986] bg-white px-3 py-2 text-[#441986] placeholder:text-[#441986]/50"
          />
          <input
            type="password"
            required
            placeholder="пароль (мин. 8 символов)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-[#441986] bg-white px-3 py-2 text-[#441986] placeholder:text-[#441986]/50"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded bg-[#0036ff] py-2 text-white disabled:opacity-50"
          >
            {busy ? "Секунду…" : mode === "login" ? "Войти" : "Зарегистрироваться"}
          </button>
          {error && <p className="text-sm underline">{error}</p>}
        </form>

        <button
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="mt-4 flex items-center gap-1 text-sm text-[#0036ff] underline"
        >
          <span aria-hidden>✎</span>
          {mode === "login"
            ? "Нет аккаунта? Зарегистрироваться"
            : "Уже есть аккаунт? Войти"}
        </button>
      </div>
    </main>
  );
}

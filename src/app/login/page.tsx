"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const sb = createBrowserSupabase();
    if (!sb) {
      setLoading(false);
      setError(
        "Авторизация недоступна: не настроен Supabase (нет NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      );
      return;
    }
    const { error: err } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="text-2xl font-semibold text-[color:var(--ink)]">Вход</h1>
      <p className="mt-1 text-sm text-[color:var(--muted)]">
        Email и пароль для доступа к сохранениям и лидерборду.
      </p>
      <form
        onSubmit={(e) => void onSubmit(e)}
        className="mt-6 space-y-4 rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-6 shadow-lg shadow-stone-900/5 dark:border-stone-700 dark:shadow-black/30"
      >
        <label className="block text-sm font-medium text-[color:var(--ink)]">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[color:var(--line)] bg-[color:var(--bg)] px-3 py-2.5 text-[color:var(--ink)] outline-none ring-[color:var(--accent)] focus-visible:ring-2 dark:border-stone-600"
          />
        </label>
        <label className="block text-sm font-medium text-[color:var(--ink)]">
          Пароль
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[color:var(--line)] bg-[color:var(--bg)] px-3 py-2.5 text-[color:var(--ink)] outline-none ring-[color:var(--accent)] focus-visible:ring-2 dark:border-stone-600"
          />
        </label>
        {error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-[color:var(--accent)] py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
        >
          {loading ? "Входим…" : "Войти"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-[color:var(--muted)]">
        Нет аккаунта?{" "}
        <Link href="/register" className="font-semibold text-[color:var(--accent)]">
          Регистрация
        </Link>
      </p>
    </div>
  );
}

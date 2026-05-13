"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import type { User } from "@supabase/supabase-js";

const linkClass = (active: boolean) =>
  [
    "rounded-xl px-3 py-2 text-sm font-medium transition",
    active
      ? "bg-[color:var(--accent-soft)] text-[color:var(--ink)]"
      : "text-[color:var(--muted)] hover:bg-stone-100/80 hover:text-[color:var(--ink)] dark:hover:bg-stone-800/80",
  ].join(" ");

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const sb = createBrowserSupabase();
    if (!sb) {
      setUser(null);
      return;
    }
    void sb.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    const sb = createBrowserSupabase();
    if (!sb) {
      router.push("/");
      router.refresh();
      return;
    }
    await sb.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--line)] bg-[color:var(--bg)]/90 backdrop-blur-md dark:border-stone-800">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-[color:var(--ink)]"
        >
          Sudoku<span className="text-[color:var(--accent)]">Lab</span>
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          <Link href="/" className={linkClass(pathname === "/")}>
            Игра
          </Link>
          <Link
            href="/leaderboard"
            className={linkClass(pathname === "/leaderboard")}
          >
            Лидерборд
          </Link>
          {user ? (
            <>
              <span className="hidden max-w-[10rem] truncate text-xs text-[color:var(--muted)] sm:inline">
                {user.email}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[color:var(--muted)] transition hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={linkClass(pathname === "/login")}
              >
                Вход
              </Link>
              <Link
                href="/register"
                className={linkClass(pathname === "/register")}
              >
                Регистрация
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useState } from "react";
import { SUDOKU_FACTS_RU } from "@/constants/sudoku-facts";

export function SudokuFactCard() {
  const [fact, setFact] = useState<string | null>(null);

  useEffect(() => {
    const i = Math.floor(Math.random() * SUDOKU_FACTS_RU.length);
    setFact(SUDOKU_FACTS_RU[i] ?? SUDOKU_FACTS_RU[0]);
  }, []);

  return (
    <section
      className="mx-auto w-full max-w-2xl px-4 pt-8"
      aria-labelledby="fact-heading"
    >
      <div className="rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] px-4 py-3.5 shadow-md shadow-stone-900/5 ring-1 ring-black/[0.04] transition-shadow duration-300 dark:border-stone-700 dark:bg-stone-900/80 dark:shadow-black/30 dark:ring-white/[0.06] sm:px-5 sm:py-4">
        <div className="flex gap-3 sm:gap-4">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[color:var(--accent-soft)] text-xl shadow-inner sm:h-11 sm:w-11"
            aria-hidden
          >
            💡
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="fact-heading"
              className="text-xs font-semibold uppercase tracking-wide text-[color:var(--accent)]"
            >
              Знаете ли вы?
            </h2>
            {fact === null ? (
              <div
                className="mt-2 space-y-2"
                aria-busy="true"
                aria-label="Загрузка факта"
              >
                <div className="h-3.5 w-full max-w-[95%] animate-pulse rounded-md bg-stone-200/90 dark:bg-stone-600/70" />
                <div className="h-3.5 w-full max-w-[80%] animate-pulse rounded-md bg-stone-200/90 dark:bg-stone-600/70" />
                <div className="h-3.5 w-full max-w-[55%] animate-pulse rounded-md bg-stone-200/90 dark:bg-stone-600/70" />
              </div>
            ) : (
              <p className="mt-1 text-sm leading-relaxed text-[color:var(--ink)] sm:text-[0.9375rem]">
                {fact}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

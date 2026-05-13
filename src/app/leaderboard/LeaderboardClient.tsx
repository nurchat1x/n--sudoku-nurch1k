"use client";

import { useCallback, useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { isAlmatySchoolName } from "@/constants/almaty-schools";

type GlobalRow = {
  user_id: string;
  school: string;
  time_seconds: number;
  points: number;
  display_name: string | null;
};

type Tab = "global" | "schools";

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function LeaderboardClient() {
  const [tab, setTab] = useState<Tab>("global");
  const [globalRows, setGlobalRows] = useState<GlobalRow[]>([]);
  const [schoolRows, setSchoolRows] = useState<{ school: string; points: number }[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const sb = createBrowserSupabase();
    if (!sb) {
      setError(
        "Лидерборд недоступен: не настроен Supabase (нет NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      );
      setLoading(false);
      return;
    }
    const { data: entries, error: e1 } = await sb
      .from("leaderboard_entries")
      .select("user_id, school, time_seconds, points")
      .order("time_seconds", { ascending: true })
      .limit(120);

    if (e1 || !entries) {
      setError(e1?.message ?? "Не удалось загрузить лидерборд");
      setLoading(false);
      return;
    }

    const ids = [...new Set(entries.map((x) => x.user_id as string))];
    const { data: profiles, error: e2 } = await sb
      .from("profiles")
      .select("id, display_name")
      .in("id", ids);

    if (e2) {
      setError(e2.message);
      setLoading(false);
      return;
    }

    const nameById = new Map(
      (profiles ?? []).map((p) => [p.id as string, p.display_name as string | null]),
    );

    const g: GlobalRow[] = entries.map((row) => ({
      user_id: row.user_id as string,
      school: row.school as string,
      time_seconds: row.time_seconds as number,
      points: row.points as number,
      display_name: nameById.get(row.user_id as string) ?? null,
    }));

    const totals = new Map<string, number>();
    for (const row of entries) {
      const school = row.school as string;
      if (!isAlmatySchoolName(school)) continue;
      totals.set(school, (totals.get(school) ?? 0) + (row.points as number));
    }

    const s = [...totals.entries()]
      .map(([school, points]) => ({ school, points }))
      .sort((a, b) => b.points - a.points);

    setGlobalRows(g);
    setSchoolRows(s);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-[color:var(--ink)]">Лидерборд</h1>
      <p className="mt-2 text-sm text-[color:var(--muted)]">
        Глобальный топ по лучшему времени партий и сумма очков школ Алматы.
      </p>

      <div className="mt-6 flex gap-2 rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-1 shadow-md dark:border-stone-700">
        <button
          type="button"
          onClick={() => setTab("global")}
          className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
            tab === "global"
              ? "bg-[color:var(--accent-soft)] text-[color:var(--ink)]"
              : "text-[color:var(--muted)] hover:bg-stone-50 dark:hover:bg-stone-800/80"
          }`}
        >
          Глобальный топ
        </button>
        <button
          type="button"
          onClick={() => setTab("schools")}
          className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
            tab === "schools"
              ? "bg-[color:var(--accent-soft)] text-[color:var(--ink)]"
              : "text-[color:var(--muted)] hover:bg-stone-50 dark:hover:bg-stone-800/80"
          }`}
        >
          Топ школ Алматы
        </button>
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-[color:var(--muted)]">
          Загрузка…
        </p>
      ) : error ? (
        <p className="mt-8 text-center text-sm text-red-600">{error}</p>
      ) : tab === "global" ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] shadow-lg dark:border-stone-700">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[color:var(--line)] bg-stone-50/80 text-xs uppercase tracking-wide text-[color:var(--muted)] dark:border-stone-700 dark:bg-stone-900/50">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Игрок</th>
                <th className="px-4 py-3">Школа</th>
                <th className="px-4 py-3">Время</th>
                <th className="px-4 py-3 text-right">Очки</th>
              </tr>
            </thead>
            <tbody>
              {globalRows.map((r, i) => (
                <tr
                  key={`${r.user_id}-${i}`}
                  className="border-b border-[color:var(--line)] last:border-0 dark:border-stone-800"
                >
                  <td className="px-4 py-3 tabular-nums text-[color:var(--muted)]">
                    {i + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-[color:var(--ink)]">
                    {r.display_name ?? "Игрок"}
                  </td>
                  <td className="max-w-[8rem] truncate px-4 py-3 text-[color:var(--muted)]">
                    {r.school}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-medium">
                    {formatTime(r.time_seconds)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[color:var(--muted)]">
                    {r.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {globalRows.length === 0 ? (
            <p className="p-6 text-center text-sm text-[color:var(--muted)]">
              Пока нет опубликованных результатов. Сыграйте и нажмите «Опубликовать
              в лидерборд» после победы.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] shadow-lg dark:border-stone-700">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[color:var(--line)] bg-stone-50/80 text-xs uppercase tracking-wide text-[color:var(--muted)] dark:border-stone-700 dark:bg-stone-900/50">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Школа</th>
                <th className="px-4 py-3 text-right">Сумма очков</th>
              </tr>
            </thead>
            <tbody>
              {schoolRows.map((r, i) => (
                <tr
                  key={r.school}
                  className="border-b border-[color:var(--line)] last:border-0 dark:border-stone-800"
                >
                  <td className="px-4 py-3 tabular-nums text-[color:var(--muted)]">
                    {i + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-[color:var(--ink)]">
                    {r.school}
                  </td>
                  <td className="px-4 py-3 text-right text-lg font-semibold tabular-nums text-[color:var(--accent)]">
                    {r.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {schoolRows.length === 0 ? (
            <p className="p-6 text-center text-sm text-[color:var(--muted)]">
              Нет данных по школам Алматы. Укажите в названии «Алматы» или выберите
              школу из списка при регистрации.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

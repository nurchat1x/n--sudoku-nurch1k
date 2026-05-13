"use server";

import { createServerSupabase } from "@/lib/supabase/server";
import type { Difficulty } from "@/lib/sudoku";

export type SerializableGame = {
  grid: (number | null)[][];
  fixed: boolean[][];
  solution: number[][];
  difficulty: Difficulty;
  hintsLeft: number;
  elapsedSeconds: number;
};

function computePoints(timeSeconds: number): number {
  return Math.max(1, Math.floor(120_000 / (timeSeconds + 30)));
}

export async function loadSavedGame(): Promise<
  | { ok: true; game: SerializableGame | null }
  | { ok: false; error: string }
> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return { ok: true, game: null };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: true, game: null };

    const { data, error } = await supabase
      .from("user_progress")
      .select(
        "current_grid, current_fixed, current_solution, difficulty, hints_left, elapsed_seconds",
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data?.current_grid || !data.current_fixed || !data.current_solution) {
      return { ok: true, game: null };
    }

    return {
      ok: true,
      game: {
        grid: data.current_grid as (number | null)[][],
        fixed: data.current_fixed as boolean[][],
        solution: data.current_solution as number[][],
        difficulty: (data.difficulty as SerializableGame["difficulty"]) ?? "medium",
        hintsLeft: data.hints_left ?? 3,
        elapsedSeconds: data.elapsed_seconds ?? 0,
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return { ok: false, error: msg };
  }
}

export async function saveGameState(
  game: SerializableGame,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return { ok: true };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: true };

    const { data: profile } = await supabase
      .from("profiles")
      .select("school")
      .eq("id", user.id)
      .maybeSingle();

    const school = profile?.school ?? "Не указано";

    const { error } = await supabase.from("user_progress").upsert(
      {
        user_id: user.id,
        school,
        current_grid: game.grid,
        current_fixed: game.fixed,
        current_solution: game.solution,
        difficulty: game.difficulty,
        hints_left: game.hintsLeft,
        elapsed_seconds: game.elapsedSeconds,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return { ok: false, error: msg };
  }
}

export async function clearSavedGame(): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return { ok: true };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: true };

    const { error } = await supabase
      .from("user_progress")
      .update({
        current_grid: null,
        current_fixed: null,
        current_solution: null,
        difficulty: null,
        hints_left: null,
        elapsed_seconds: 0,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return { ok: false, error: msg };
  }
}

export async function publishToLeaderboard(
  timeSeconds: number,
): Promise<{ ok: boolean; error?: string; points?: number }> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return {
        ok: false,
        error:
          "Лидерборд недоступен: не настроен Supabase (нет NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      };
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Нужна авторизация" };

    const { data: row, error: fetchErr } = await supabase
      .from("user_progress")
      .select("school, games_played, best_time_seconds, total_score")
      .eq("user_id", user.id)
      .single();

    if (fetchErr || !row) return { ok: false, error: fetchErr?.message ?? "Нет профиля" };

    const points = computePoints(timeSeconds);

    const { error: insErr } = await supabase.from("leaderboard_entries").insert({
      user_id: user.id,
      school: row.school,
      time_seconds: timeSeconds,
      points,
    });
    if (insErr) return { ok: false, error: insErr.message };

    const gamesPlayed = (row.games_played ?? 0) + 1;
    const best =
      row.best_time_seconds == null
        ? timeSeconds
        : Math.min(row.best_time_seconds, timeSeconds);
    const total = (row.total_score ?? 0) + points;

    const { error: upErr } = await supabase
      .from("user_progress")
      .update({
        games_played: gamesPlayed,
        best_time_seconds: best,
        total_score: total,
        current_grid: null,
        current_fixed: null,
        current_solution: null,
        difficulty: null,
        hints_left: null,
        elapsed_seconds: 0,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (upErr) return { ok: false, error: upErr.message };
    return { ok: true, points };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return { ok: false, error: msg };
  }
}

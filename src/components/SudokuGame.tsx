"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  clearSavedGame,
  loadSavedGame,
  publishToLeaderboard,
  saveGameState,
} from "@/app/actions/game";
import { CoachToast } from "@/components/CoachToast";
import { WinModal } from "@/components/WinModal";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { explainHintPlacement } from "@/lib/hintCoach";
import {
  type Difficulty,
  createPuzzle,
  isSolved,
  labelDifficulty,
  violatesSudoku,
} from "@/lib/sudoku";
import type { User } from "@supabase/supabase-js";

const SIZE = 9;
const MAX_HINTS = 3;

function emptyGrid(): (number | null)[][] {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => null),
  );
}

function emptyFixed(): boolean[][] {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => false),
  );
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function SudokuGame() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [grid, setGrid] = useState<(number | null)[][]>(() => emptyGrid());
  const [fixed, setFixed] = useState<boolean[][]>(() => emptyFixed());
  const gridRef = useRef(grid);
  gridRef.current = grid;

  const [selected, setSelected] = useState<{ row: number; col: number } | null>(
    null,
  );
  const [errorCell, setErrorCell] = useState<{ row: number; col: number } | null>(
    null,
  );
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [booted, setBooted] = useState(false);
  const [solution, setSolution] = useState<number[][] | null>(null);
  const [hintsLeft, setHintsLeft] = useState(MAX_HINTS);
  const [winOpen, setWinOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalTimeSeconds, setFinalTimeSeconds] = useState<number | null>(null);

  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<
    "idle" | "loading" | "done" | "error"
  >("idle");
  const [publishError, setPublishError] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startNewGame = useCallback((diff: Difficulty) => {
    const { puzzle, solution: sol } = createPuzzle(diff);
    const nextFixed = emptyFixed();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        nextFixed[r][c] = puzzle[r][c] !== null;
      }
    }
    const nextGrid = puzzle.map((row) => [...row]);
    gridRef.current = nextGrid;
    setGrid(nextGrid);
    setFixed(nextFixed);
    setSolution(sol.map((row) => [...row]));
    setHintsLeft(MAX_HINTS);
    setWinOpen(false);
    setErrorCell(null);
    setSelected(null);
    setElapsedSeconds(0);
    setFinalTimeSeconds(null);
    setPublishStatus("idle");
    setPublishError(null);
    void clearSavedGame();
  }, []);

  const applySaved = useCallback((g: {
    grid: (number | null)[][];
    fixed: boolean[][];
    solution: number[][];
    difficulty: Difficulty;
    hintsLeft: number;
    elapsedSeconds: number;
  }) => {
    gridRef.current = g.grid.map((r) => [...r]);
    setGrid(g.grid.map((r) => [...r]));
    setFixed(g.fixed.map((r) => [...r]));
    setSolution(g.solution.map((r) => [...r]));
    setDifficulty(g.difficulty);
    setHintsLeft(g.hintsLeft);
    setElapsedSeconds(g.elapsedSeconds);
    setWinOpen(false);
    setErrorCell(null);
    setSelected(null);
    setFinalTimeSeconds(null);
    setPublishStatus("idle");
    setPublishError(null);
  }, []);

  useEffect(() => {
    const sb = createBrowserSupabase();
    if (!sb) {
      setUser(null);
      setAuthReady(true);
      return;
    }
    void sb.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useLayoutEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    void (async () => {
      if (user) {
        const res = await loadSavedGame();
        if (cancelled) return;
        if (res.ok && res.game) {
          applySaved({
            grid: res.game.grid,
            fixed: res.game.fixed,
            solution: res.game.solution,
            difficulty: res.game.difficulty,
            hintsLeft: res.game.hintsLeft,
            elapsedSeconds: res.game.elapsedSeconds,
          });
        } else {
          startNewGame("medium");
        }
      } else {
        startNewGame("medium");
      }
      setBooted(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, applySaved, startNewGame]);

  useEffect(() => {
    if (!booted || winOpen) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [booted, winOpen]);

  useEffect(() => {
    if (!solution || !booted || winOpen) return;
    if (isSolved(grid, solution)) {
      setFinalTimeSeconds(elapsedSeconds);
      setWinOpen(true);
    }
  }, [grid, solution, booted, elapsedSeconds, winOpen]);

  useEffect(() => {
    if (!user || !booted || !solution || winOpen) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void saveGameState({
        grid,
        fixed,
        solution,
        difficulty,
        hintsLeft,
        elapsedSeconds,
      });
    }, 900);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [
    user,
    booted,
    grid,
    fixed,
    solution,
    difficulty,
    hintsLeft,
    elapsedSeconds,
    winOpen,
  ]);

  const trySetCell = useCallback(
    (row: number, col: number, value: number | null) => {
      if (winOpen) return;
      if (fixed[row][col]) return;
      const prev = gridRef.current;

      if (value === null) {
        setErrorCell(null);
        const next = prev.map((r) => [...r]);
        next[row][col] = null;
        gridRef.current = next;
        setGrid(next);
        return;
      }

      if (violatesSudoku(prev, row, col, value)) {
        setErrorCell({ row, col });
        return;
      }

      setErrorCell(null);
      const next = prev.map((r) => [...r]);
      next[row][col] = value;
      gridRef.current = next;
      setGrid(next);
    },
    [fixed, winOpen],
  );

  const applyHint = useCallback(() => {
    if (winOpen || !selected || hintsLeft <= 0 || !solution) return;
    const { row, col } = selected;
    if (fixed[row][col]) return;
    const prev = gridRef.current;
    const digit = solution[row][col];
    if (prev[row][col] === digit) return;

    const msg = explainHintPlacement(prev, row, col, digit);
    setCoachMessage(msg);

    setErrorCell(null);
    const next = prev.map((r) => [...r]);
    next[row][col] = digit;
    gridRef.current = next;
    setGrid(next);
    setHintsLeft((h) => h - 1);
  }, [winOpen, selected, hintsLeft, solution, fixed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (winOpen) return;
      if (!selected) return;
      const { row, col } = selected;

      if (e.key === "Backspace" || e.key === "Delete") {
        if (fixed[row][col]) return;
        e.preventDefault();
        trySetCell(row, col, null);
        return;
      }

      const n = e.key;
      if (/^[1-9]$/.test(n)) {
        if (fixed[row][col]) return;
        e.preventDefault();
        trySetCell(row, col, Number.parseInt(n, 10));
        return;
      }

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        let nr = row;
        let nc = col;
        if (e.key === "ArrowUp") nr = Math.max(0, row - 1);
        if (e.key === "ArrowDown") nr = Math.min(SIZE - 1, row + 1);
        if (e.key === "ArrowLeft") nc = Math.max(0, col - 1);
        if (e.key === "ArrowRight") nc = Math.min(SIZE - 1, col + 1);
        setSelected({ row: nr, col: nc });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, fixed, trySetCell, winOpen]);

  const cellClass = (row: number, col: number) => {
    const thickRight = col === 2 || col === 5;
    const thickBottom = row === 2 || row === 5;
    const isSelected = selected?.row === row && selected?.col === col;
    const isFixed = fixed[row][col];
    const isError = errorCell?.row === row && errorCell?.col === col;

    return [
      "relative flex aspect-square min-h-0 min-w-0 items-center justify-center text-lg tabular-nums transition-colors duration-150",
      "border-[color:var(--line)]",
      isFixed
        ? "bg-stone-200/95 font-semibold text-[color:var(--ink)] dark:bg-stone-700/75 dark:font-semibold"
        : "bg-[color:var(--surface)] font-medium",
      "border-r border-b",
      thickRight ? "border-r-[color:var(--line-strong)] border-r-[2.5px]" : "",
      thickBottom ? "border-b-[color:var(--line-strong)] border-b-[2.5px]" : "",
      isError
        ? "z-[2] bg-[color:var(--error-soft)] ring-2 ring-[color:var(--error)] ring-inset"
        : isSelected
          ? "z-[1] bg-[color:var(--accent-soft)] ring-2 ring-[color:var(--accent)] ring-inset"
          : !isFixed &&
              "hover:bg-stone-100/80 dark:hover:bg-stone-800/50",
    ]
      .filter(Boolean)
      .join(" ");
  };

  const onNewGame = () => {
    startNewGame(difficulty);
  };

  const selectedEditable =
    selected !== null && !fixed[selected.row][selected.col];

  const hintCanApply =
    selected !== null &&
    solution !== null &&
    !fixed[selected.row][selected.col] &&
    (grid[selected.row][selected.col] === null ||
      grid[selected.row][selected.col] !==
        solution[selected.row][selected.col]);

  const canHint =
    !winOpen && hintsLeft > 0 && hintCanApply && selected !== null;

  const onPublish = async () => {
    if (!user) return;
    const t = finalTimeSeconds ?? elapsedSeconds;
    setPublishStatus("loading");
    setPublishError(null);
    const res = await publishToLeaderboard(t);
    if (!res.ok) {
      setPublishStatus("error");
      setPublishError(res.error ?? "Ошибка");
      return;
    }
    setPublishStatus("done");
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 pb-12 pt-2">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] px-4 py-3 shadow-md shadow-stone-900/5 dark:border-stone-700 dark:shadow-black/25">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-[color:var(--muted)]">
            Время
          </p>
          <p className="text-2xl font-semibold tabular-nums text-[color:var(--ink)]">
            {formatTime(winOpen ? (finalTimeSeconds ?? elapsedSeconds) : elapsedSeconds)}
          </p>
        </div>
        <div className="text-right text-xs text-[color:var(--muted)]">
          {user ? (
            <span className="line-clamp-2">
              {user.email}
            </span>
          ) : (
            <span>Гость — прогресс только в этом браузере</span>
          )}
        </div>
      </div>

      <header className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--ink)] sm:text-[1.75rem]">
          Судоку
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">
          Выберите ячейку и введите цифру{" "}
          <span className="whitespace-nowrap">1–9</span>
        </p>
      </header>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <label className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
            <span className="sr-only">Сложность</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              disabled={winOpen}
              className="rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] px-3 py-2.5 text-sm font-medium text-[color:var(--ink)] shadow-md shadow-stone-900/5 outline-none ring-[color:var(--accent)] focus-visible:ring-2 disabled:opacity-50 dark:bg-stone-900 dark:shadow-black/20"
            >
              <option value="easy">{labelDifficulty("easy")}</option>
              <option value="medium">{labelDifficulty("medium")}</option>
              <option value="hard">{labelDifficulty("hard")}</option>
            </select>
          </label>
          <button
            type="button"
            onClick={onNewGame}
            disabled={winOpen}
            className="rounded-xl border border-[color:var(--line-strong)] bg-[color:var(--surface)] px-4 py-2.5 text-sm font-semibold text-[color:var(--ink)] shadow-md shadow-stone-900/5 transition hover:bg-stone-50 disabled:opacity-50 dark:hover:bg-stone-800 dark:shadow-black/20"
          >
            Новая игра
          </button>
        </div>
        <button
          type="button"
          onClick={applyHint}
          disabled={!canHint}
          title={
            !selected
              ? "Выберите ячейку"
              : !hintCanApply
                ? "Здесь уже правильная цифра или ячейка закреплена"
                : hintsLeft <= 0
                  ? "Подсказки закончились"
                  : undefined
          }
          className="rounded-xl border border-dashed border-[color:var(--accent)] bg-[color:var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-teal-900 shadow-md shadow-teal-900/10 transition duration-200 hover:opacity-90 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40 dark:text-teal-100 dark:shadow-black/30"
        >
          Подсказка
          <span className="ml-1.5 tabular-nums text-xs font-medium opacity-80">
            (осталось {hintsLeft})
          </span>
        </button>
      </div>

      <div
        className={`overflow-hidden rounded-xl border-[2.5px] border-[color:var(--line-strong)] bg-[color:var(--surface)] shadow-lg shadow-stone-900/10 ring-1 ring-black/5 transition-opacity duration-300 dark:shadow-black/40 dark:ring-white/10 ${!booted ? "opacity-60" : ""} ${winOpen ? "pointer-events-none opacity-60" : ""}`}
        role="grid"
        aria-label="Сетка судоку девять на девять"
      >
        <div className="grid grid-cols-9">
          {grid.map((row, r) =>
            row.map((value, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                role="gridcell"
                aria-selected={selected?.row === r && selected?.col === c}
                className={cellClass(r, c)}
                onClick={() => setSelected({ row: r, col: c })}
              >
                {value ?? "\u00a0"}
              </button>
            )),
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            disabled={winOpen || !selected || !selectedEditable}
            onClick={() => {
              if (!selected || !selectedEditable) return;
              trySetCell(selected.row, selected.col, n);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] text-base font-semibold text-[color:var(--ink)] shadow-md shadow-stone-900/5 transition hover:border-[color:var(--line-strong)] hover:bg-stone-50 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-stone-800 dark:shadow-black/20"
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          disabled={winOpen || !selected || !selectedEditable}
          onClick={() => {
            if (!selected || !selectedEditable) return;
            trySetCell(selected.row, selected.col, null);
          }}
          className="flex h-11 min-w-[5.5rem] items-center justify-center rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] px-3 text-sm font-medium text-[color:var(--muted)] shadow-md shadow-stone-900/5 transition hover:border-[color:var(--line-strong)] hover:bg-stone-50 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-stone-800 dark:shadow-black/20"
        >
          Очистить
        </button>
      </div>

      <WinModal
        open={winOpen}
        finalTimeSeconds={finalTimeSeconds ?? elapsedSeconds}
        isAuthed={Boolean(user)}
        onPlayAgain={() => startNewGame(difficulty)}
        onPublish={user ? onPublish : undefined}
        publishStatus={publishStatus}
        publishError={publishError}
      />

      <CoachToast
        message={coachMessage}
        onDismiss={() => setCoachMessage(null)}
      />
    </div>
  );
}

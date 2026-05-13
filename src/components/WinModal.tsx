"use client";

import { useEffect } from "react";

const CELEBRATION_GIF =
  "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif";

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type WinModalProps = {
  open: boolean;
  finalTimeSeconds: number;
  isAuthed: boolean;
  onPlayAgain: () => void;
  onPublish?: () => void | Promise<void>;
  publishStatus: "idle" | "loading" | "done" | "error";
  publishError?: string | null;
};

export function WinModal({
  open,
  finalTimeSeconds,
  isAuthed,
  onPlayAgain,
  onPublish,
  publishStatus,
  publishError,
}: WinModalProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-[win-backdrop-in_0.28s_ease-out_both]"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-stone-900/50 backdrop-blur-[3px] dark:bg-black/65"
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="win-modal-title"
        className="relative z-[1] w-full max-w-md overflow-hidden rounded-3xl border border-[color:var(--line)] bg-[color:var(--surface)] shadow-2xl shadow-stone-900/25 ring-1 ring-black/5 animate-[win-panel-in_0.42s_cubic-bezier(0.16,1,0.3,1)_both] dark:border-stone-600 dark:shadow-black/50 dark:ring-white/10"
      >
        <div className="border-b border-[color:var(--line)] bg-gradient-to-br from-[color:var(--accent-soft)] to-transparent px-6 pb-4 pt-7 text-center dark:from-teal-950/45 dark:to-transparent">
          <h2
            id="win-modal-title"
            className="text-xl font-semibold leading-snug tracking-tight text-[color:var(--ink)] sm:text-2xl"
          >
            Вау! Вы молодец! Вы прошли это Судоку!
          </h2>
          <p className="mt-3 text-sm font-medium text-[color:var(--muted)]">
            Ваше время:{" "}
            <span className="text-lg font-semibold tabular-nums text-[color:var(--ink)]">
              {formatTime(finalTimeSeconds)}
            </span>
          </p>
        </div>
        <div className="px-6 py-6">
          <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-stone-50 shadow-inner dark:border-stone-600 dark:bg-stone-800/80">
            {/* eslint-disable-next-line @next/next/no-img-element -- внешний GIF (Giphy) по ТЗ */}
            <img
              src={CELEBRATION_GIF}
              alt="Празднующий кот — поздравление с победой в судоку"
              className="mx-auto h-auto max-h-52 w-full object-cover sm:max-h-60"
              width={480}
              height={270}
              loading="eager"
              decoding="async"
            />
          </div>

          {isAuthed && onPublish ? (
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => void onPublish()}
                disabled={publishStatus === "loading" || publishStatus === "done"}
                className="w-full rounded-2xl border border-[color:var(--line-strong)] bg-[color:var(--surface)] px-4 py-3 text-sm font-semibold text-[color:var(--ink)] shadow-md transition duration-200 hover:bg-stone-50 disabled:opacity-50 dark:hover:bg-stone-800"
              >
                {publishStatus === "loading"
                  ? "Публикация…"
                  : publishStatus === "done"
                    ? "Уже в лидерборде"
                    : "Опубликовать в лидерборд"}
              </button>
              {publishStatus === "error" && publishError ? (
                <p className="text-center text-xs text-red-600 dark:text-red-400">
                  {publishError}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-center text-xs text-[color:var(--muted)]">
              Войдите, чтобы публиковать результат в лидерборд.
            </p>
          )}

          <button
            type="button"
            onClick={onPlayAgain}
            className="mt-4 w-full rounded-2xl border border-[color:var(--line-strong)] bg-[color:var(--accent)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/20 transition duration-200 hover:opacity-95 active:scale-[0.99] dark:border-teal-600 dark:bg-teal-600 dark:shadow-black/30"
          >
            Играть снова
          </button>
        </div>
      </div>
    </div>
  );
}

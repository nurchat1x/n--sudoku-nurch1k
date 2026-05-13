"use client";

import { useEffect } from "react";

type CoachToastProps = {
  message: string | null;
  onDismiss: () => void;
  durationMs?: number;
};

export function CoachToast({
  message,
  onDismiss,
  durationMs = 5200,
}: CoachToastProps) {
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => onDismiss(), durationMs);
    return () => window.clearTimeout(t);
  }, [message, onDismiss, durationMs]);

  if (!message) return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[60] w-[min(92vw,22rem)] -translate-x-1/2"
    >
      <div className="pointer-events-auto animate-[toast-in_0.35s_cubic-bezier(0.16,1,0.3,1)_both] rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] px-4 py-3 text-sm leading-snug text-[color:var(--ink)] shadow-xl shadow-stone-900/15 ring-1 ring-black/5 dark:border-stone-600 dark:bg-stone-900 dark:shadow-black/40 dark:ring-white/10">
        <div className="flex gap-2">
          <span className="shrink-0 text-base" aria-hidden>
            ✨
          </span>
          <p>{message}</p>
        </div>
      </div>
    </div>
  );
}

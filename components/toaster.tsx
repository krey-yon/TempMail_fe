"use client";

import { createContext, use, useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle, WarningCircle, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type Tone = "info" | "error";
type Toast = { id: number; message: string; tone: Tone; closing?: boolean };
type Notify = (message: string, tone?: Tone) => void;

const ToastContext = createContext<Notify>(() => {});

const AUTO_DISMISS_MS = 3800;
const EXIT_MS = 170;

export function useToast(): Notify {
  return use(ToastContext);
}

export function Toaster({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const pausedRef = useRef(false);

  const clearTimer = useCallback((id: number) => {
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id: number) => {
      clearTimer(id);
      setToasts((current) => current.map((t) => (t.id === id ? { ...t, closing: true } : t)));
      setTimeout(() => {
        setToasts((current) => current.filter((t) => t.id !== id));
      }, EXIT_MS);
    },
    [clearTimer],
  );

  const scheduleDismiss = useCallback(
    (id: number, delay = AUTO_DISMISS_MS) => {
      clearTimer(id);
      if (pausedRef.current) return;
      const timer = setTimeout(() => dismiss(id), delay);
      timers.current.set(id, timer);
    },
    [clearTimer, dismiss],
  );

  const notify = useCallback<Notify>(
    (message, tone = "info") => {
      const id = ++nextId.current;
      setToasts((current) => {
        const active = current.filter((t) => !t.closing);
        const dropped = active.slice(0, Math.max(0, active.length - 2));
        for (const item of dropped) clearTimer(item.id);
        return [...active.slice(-2), { id, message, tone }];
      });
      scheduleDismiss(id);
    },
    [clearTimer, scheduleDismiss],
  );

  const pauseAll = () => {
    pausedRef.current = true;
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
  };

  const resumeAll = () => {
    pausedRef.current = false;
    setToasts((current) => {
      for (const item of current) {
        if (!item.closing) scheduleDismiss(item.id, 2200);
      }
      return current;
    });
  };

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer);
      activeTimers.clear();
    };
  }, []);

  const infoToasts = toasts.filter((t) => t.tone === "info");
  const errorToasts = toasts.filter((t) => t.tone === "error");

  return (
    <ToastContext value={notify}>
      {children}
      <div
        onMouseEnter={pauseAll}
        onMouseLeave={resumeAll}
        onFocus={pauseAll}
        onBlur={resumeAll}
        className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4"
      >
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-2">
          {infoToasts.map((t) => (
            <ToastPill key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
        <div role="alert" aria-live="assertive" className="flex flex-col items-center gap-2">
          {errorToasts.map((t) => (
            <ToastPill key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
      </div>
    </ToastContext>
  );
}

function ToastPill({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const isError = toast.tone === "error";
  return (
    <div
      data-state={toast.closing ? "closing" : "open"}
      className={cn(
        "t-toast pointer-events-auto flex max-w-[min(92vw,420px)] items-center gap-2.5 rounded-full py-2 pr-2 pl-3.5 text-sm font-medium",
        isError
          ? "bg-stamp text-stamp-ink shadow-(--shadow-floating)"
          : "surface-floating text-ink",
      )}
    >
      {isError ? (
        <WarningCircle size={17} weight="fill" className="shrink-0" aria-hidden />
      ) : (
        <CheckCircle size={17} weight="fill" className="shrink-0 text-stamp" aria-hidden />
      )}
      <span className="text-pretty">{toast.message}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className={cn(
          "t-press-icon t-touch-target grid size-6 shrink-0 place-items-center rounded-full",
          isError ? "text-stamp-ink/80 hover:bg-black/15 hover:text-stamp-ink" : "t-hover-desk text-ink-3",
        )}
      >
        <X size={13} weight="bold" />
      </button>
    </div>
  );
}

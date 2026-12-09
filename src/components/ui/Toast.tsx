"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";

export type ToastTone = "info" | "success" | "warn" | "bad";

export type ToastOptions = {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Milliseconds before it disappears. Default 6000. */
  duration?: number;
};

type ToastItem = Required<Omit<ToastOptions, "description">> & {
  id: number;
  description?: string;
};

const toneClasses: Record<ToastTone, string> = {
  info: "bg-surface shadow-memphis",
  success: "bg-teal shadow-memphis-black",
  warn: "bg-yellow shadow-memphis-black",
  bad: "bg-pink shadow-memphis-black",
};

const MAX_VISIBLE = 3;

type ToastContextValue = { toast: (options: ToastOptions) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

/** Wrap the app once (in the root layout). Renders the toast stack. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const toast = useCallback(
    ({ title, description, tone = "info", duration = 6000 }: ToastOptions) => {
      const id = nextId.current++;
      setToasts((current) =>
        [...current, { id, title, description, tone, duration }].slice(-MAX_VISIBLE),
      );
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), duration),
      );
    },
    [dismiss],
  );

  // Clear any pending timers if the provider ever unmounts.
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext value={value}>
      {children}
      <section
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-50"
      >
        {/* aria-live: screen readers announce new toasts without moving focus. */}
        <ol aria-live="polite" className="flex w-[min(360px,calc(100vw-2rem))] flex-col gap-4">
          {toasts.map((t) => (
            <li
              key={t.id}
              className={cn(
                "pointer-events-auto flex items-start gap-3 border-3 border-ink p-4 text-ink",
                "motion-safe:animate-toast-in",
                toneClasses[t.tone],
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{t.title}</p>
                {t.description && <p className="mt-1">{t.description}</p>}
              </div>
              <IconButton label="Dismiss notification" icon="✕" onClick={() => dismiss(t.id)} />
            </li>
          ))}
        </ol>
      </section>
    </ToastContext>
  );
}

/** Call inside any client component: const { toast } = useToast(); */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

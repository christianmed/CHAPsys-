"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

export type ToastVariant = "success" | "info" | "warning" | "danger";

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
  action?: ToastAction;
  duration?: number;
};

type ToastEntry = ToastInput & {
  id: string;
};

type ToastContextValue = {
  toast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue>({
  toast: () => "",
  dismissToast: () => {},
});

const TOAST_ICONS: Record<
  ToastVariant,
  { Icon: typeof CheckCircle2; iconClass: string }
> = {
  success: {
    Icon: CheckCircle2,
    iconClass: "text-[#4f8a5a] dark:text-[#9ece6a]",
  },
  info: {
    Icon: Info,
    iconClass: "text-[#5a82d6] dark:text-[#7aa2f7]",
  },
  warning: {
    Icon: AlertTriangle,
    iconClass: "text-[#cf9b4e] dark:text-[#e0af68]",
  },
  danger: {
    Icon: AlertCircle,
    iconClass: "text-[#cf586c] dark:text-[#f7768e]",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastEntry[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput): string => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = input.duration ?? (input.action ? 5500 : 3800);

      setItems((prev) => [...prev.slice(-2), { ...input, id }]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}
      {items.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="false"
          className="pointer-events-none fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
        >
          {items.map((item) => {
            const variant = item.variant ?? "success";
            const { Icon, iconClass } = TOAST_ICONS[variant];

            return (
              <div
                key={item.id}
                role="status"
                className="apsys-toast-in pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xl dark:border-[#2f3654] dark:bg-[#1a1b26]"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon className={`mt-0.5 size-4 shrink-0 ${iconClass}`} />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-[#f8fafc] break-words">
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 break-words">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.action && (
                    <button
                      type="button"
                      onClick={() => {
                        item.action?.onClick();
                        dismissToast(item.id);
                      }}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 active:scale-[0.97] dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#7aa2f7] dark:hover:bg-[#252b42]"
                    >
                      {item.action.label}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => dismissToast(item.id)}
                    aria-label="Cerrar notificación"
                    className="inline-flex size-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-[#1f202c] dark:hover:text-zinc-200"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

"use client";

import React, {
  useEffect,
  useCallback,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { X } from "lucide-react";

export type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
};

const MAX_WIDTHS = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
};

/**
 * Modal Canónico de APSys (Emil Kowalski + Impeccable + Tokyo Night).
 * - Cero scale(0) para evitar desgarre visual: transición suave de opacidad y scale-[0.98] a scale-100.
 * - Backdrop sutil con desenfoque suave (backdrop-blur-xs).
 * - Cierre accesible con tecla Escape y click en backdrop.
 * - Cromo neutro (#1a1b26 dark / white light).
 */
export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = "md",
  className = "",
}: ModalProps) {
  const modalId = useId();
  const titleId = `${modalId}-title`;
  const descId = `${modalId}-desc`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Manejo de Escape y trampa de foco accesible (WCAG 2.4.3)
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    window.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Mover foco inicial al primer control enfocable del modal o al contenedor
    const focusTimer = requestAnimationFrame(() => {
      if (!dialogRef.current) return;
      const autoTarget =
        dialogRef.current.querySelector<HTMLElement>(
          'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([aria-label="Cerrar modal"]):not([disabled])',
        ) ??
        dialogRef.current.querySelector<HTMLElement>(
          'button:not([disabled])',
        );
      (autoTarget ?? dialogRef.current).focus?.();
    });

    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 focus:outline-none"
    >
      {/* Backdrop con desenfoque suave */}
      <div
        className="apsys-backdrop-in fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Contenedor del Diálogo */}
      <div
        className={`apsys-modal-in relative w-full ${MAX_WIDTHS[maxWidth]} rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-[#24283b] dark:bg-[#1a1b26] dark:text-[#f8fafc] ${className}`}
      >
        {/* Cabecera */}
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#24283b]">
            <div className="space-y-1 pr-6 min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-base font-semibold tracking-tight text-zinc-900 dark:text-[#f8fafc] break-words"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id={descId}
                  className="text-xs text-zinc-500 dark:text-zinc-400 break-words"
                >
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar modal"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] active:scale-[0.97] touch-manipulation dark:text-zinc-500 dark:hover:bg-[#1f202c] dark:hover:text-zinc-200"
            >
              <X className="size-4 shrink-0" />
            </button>
          </div>
        )}

        {/* Cuerpo */}
        <div className="pt-4 pb-2 max-h-[75dvh] overflow-y-auto overscroll-contain">
          {children}
        </div>

        {/* Pie de acción */}
        {footer && (
          <div className="mt-5 flex items-center justify-end gap-2 border-t border-zinc-100 pt-4 dark:border-[#24283b]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { forwardRef, type ButtonHTMLAttributes } from "react";
import Link from "next/link";
import { Loader2, type LucideIcon } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm dark:border dark:border-transparent dark:bg-[#f8fafc] dark:text-[#16161e] dark:hover:bg-zinc-200",
  secondary:
    "bg-zinc-100 text-zinc-800 hover:bg-zinc-200 dark:bg-[#16161e] dark:text-zinc-200 dark:hover:bg-[#1f202c]",
  outline:
    "border border-zinc-200 bg-white text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-[#24283b] dark:bg-[#1a1b26] dark:text-zinc-200 dark:hover:border-[#2f3654] dark:hover:bg-[#1f202c]",
  ghost:
    "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]",
  danger:
    "border border-rose-200 bg-rose-50 text-[#a83246] hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-[#f7768e] dark:hover:bg-rose-900/60",
};

const BUTTON_SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs font-semibold rounded-xl gap-1.5",
  md: "h-9 px-4 text-xs font-semibold rounded-xl gap-2",
  lg: "h-11 px-5 text-sm font-semibold rounded-xl gap-2.5",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  isLoading?: boolean;
  href?: string;
};

/**
 * Botón universal con micro-interacción física (:active:scale-[0.97])
 * y optimización contra tap-delay (touch-action: manipulation).
 * Soporta tanto acciones interactivas (`<button>`) como navegación accesible (`<Link>`).
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      icon: Icon,
      isLoading,
      disabled,
      href,
      children,
      className = "",
      ...props
    },
    ref,
  ) => {
    const classes = `inline-flex items-center justify-center font-medium transition-[transform,background-color,border-color,color,opacity] duration-150 ease-out touch-manipulation active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#16161e] disabled:pointer-events-none disabled:opacity-50 ${BUTTON_VARIANT_STYLES[variant]} ${BUTTON_SIZE_STYLES[size]} ${className}`;

    if (href) {
      const esExterno = /^https?:\/\//i.test(href);
      const dataTestId = (props as Record<string, unknown>)["data-testid"] as
        | string
        | undefined;
      if (esExterno) {
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={dataTestId}
            aria-label={props["aria-label"]}
            title={props.title}
            className={classes}
          >
            {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
            {children}
          </a>
        );
      }
      return (
        <Link
          href={href}
          data-testid={dataTestId}
          aria-label={props["aria-label"]}
          title={props.title}
          className={classes}
        >
          {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
          {children}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={classes}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          Icon && <Icon className="size-4 shrink-0" />
        )}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

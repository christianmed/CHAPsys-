import React, { type ReactNode } from "react";
import Link from "next/link";
import { type LucideIcon } from "lucide-react";

export type CardProps = {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  href?: string;
  disableScale?: boolean;
};

/**
 * Contenedor universal de tarjeta bajo estándares Impeccable & Taste Skill.
 * Superficie neutra (blanca en claro, #1a1b26 en oscuro), micro-borde sutil y sombra mínima.
 */
export function Card({
  children,
  className = "",
  onClick,
  href,
  disableScale = false,
}: CardProps) {
  const baseClasses =
    "rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-[#24283b] dark:bg-[#1a1b26]";
  const interactionClasses = disableScale
    ? "hover:border-zinc-300 dark:hover:border-[#2f3654] hover:bg-zinc-50/50 dark:hover:bg-[#1f202c]/30 active:opacity-95"
    : "hover:border-zinc-300 dark:hover:border-[#2f3654] active:scale-[0.97]";

  if (href) {
    return (
      <Link
        href={href}
        className={`block w-full text-left transition-[transform,background-color,border-color,opacity] duration-150 ease-out touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${interactionClasses} ${baseClasses} ${className}`}
      >
        {children}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left transition-[transform,background-color,border-color,opacity] duration-150 ease-out touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${interactionClasses} ${baseClasses} ${className}`}
      >
        {children}
      </button>
    );
  }

  return <div className={`${baseClasses} ${className}`}>{children}</div>;
}

export type KpiCardProps = {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  variant?: "default" | "info" | "warning" | "danger" | "success";
  size?: "sm" | "md";
  onClick?: () => void;
  href?: string;
  className?: string;
};

const KPI_ICON_STYLES = {
  default: "text-zinc-400 dark:text-zinc-500",
  info: "text-[#5a82d6] dark:text-[#7aa2f7]",
  warning: "text-[#cf9b4e] dark:text-[#e0af68]",
  danger: "text-[#cf586c] dark:text-[#f7768e]",
  success: "text-[#4f8a5a] dark:text-[#9ece6a]",
};

const KPI_VALUE_STYLES = {
  default: "text-zinc-900 dark:text-zinc-50",
  info: "text-[#3b5998] dark:text-[#7aa2f7]",
  warning: "text-[#966b24] dark:text-[#e0af68]",
  danger: "text-[#a83246] dark:text-[#f7768e]",
  success: "text-[#2e6237] dark:text-[#9ece6a]",
};

/**
 * Tarjeta de métrica cuantitativa (KPI) estandarizada.
 * Jerarquía tipográfica audaz con cromo 100% neutro.
 * Soporta variante regular (`size="md"`) y compacta para paneles divididos (`size="sm"`).
 */
export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = "default",
  size = "md",
  onClick,
  href,
  className = "",
}: KpiCardProps) {
  const isSmall = size === "sm";

  const content = (
    <div
      className={`flex flex-col justify-between h-full ${
        isSmall ? "p-3.5 min-h-[92px]" : "p-4 sm:p-5 min-h-[115px]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`min-w-0 truncate font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 ${
            isSmall ? "text-[11px]" : "text-[10px] sm:text-xs"
          }`}
        >
          {title}
        </span>
        {Icon && (
          <span
            className={`flex shrink-0 items-center justify-center ${KPI_ICON_STYLES[variant]}`}
          >
            <Icon className={isSmall ? "size-4" : "size-4.5"} />
          </span>
        )}
      </div>

      <div className={isSmall ? "mt-2" : "mt-3"}>
        <div
          className={`tracking-tight truncate tabular-nums ${
            isSmall
              ? "text-lg sm:text-xl font-bold font-mono"
              : "text-xl sm:text-2xl font-extrabold"
          } ${KPI_VALUE_STYLES[variant]}`}
        >
          {value}
        </div>

        {subtitle ? (
          <div
            className={`text-zinc-500 dark:text-zinc-400 break-words ${
              isSmall ? "mt-0.5 text-[11px]" : "mt-1 text-xs"
            }`}
          >
            {subtitle}
          </div>
        ) : (
          <div className={isSmall ? "h-3" : "h-4"} aria-hidden="true" />
        )}
      </div>
    </div>
  );

  return (
    <Card href={href} onClick={onClick} className={className}>
      {content}
    </Card>
  );
}

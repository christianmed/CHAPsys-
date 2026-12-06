import React, { type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";

export type KpiStripVariant =
  | "default"
  | "info"
  | "warning"
  | "danger"
  | "success";

export type KpiStripItem = {
  key?: string;
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  variant?: KpiStripVariant;
};

const STRIP_ICON_STYLES: Record<KpiStripVariant, string> = {
  default: "text-zinc-400 dark:text-zinc-500",
  info: "text-[#5a82d6] dark:text-[#7aa2f7]",
  warning: "text-[#cf9b4e] dark:text-[#e0af68]",
  danger: "text-[#cf586c] dark:text-[#f7768e]",
  success: "text-[#4f8a5a] dark:text-[#9ece6a]",
};

const STRIP_VALUE_STYLES: Record<KpiStripVariant, string> = {
  default: "text-zinc-900 dark:text-zinc-50",
  info: "text-[#3b5998] dark:text-[#7aa2f7]",
  warning: "text-[#966b24] dark:text-[#e0af68]",
  danger: "text-[#a83246] dark:text-[#f7768e]",
  success: "text-[#2e6237] dark:text-[#9ece6a]",
};

export type KpiStripProps = {
  items: KpiStripItem[];
  columns?: 2 | 3 | 4;
  className?: string;
};

const GRID_COLS: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
};

/**
 * Tira métrica plana con divisores de 1px (hairlines) para paneles inspectores (Master-Detail).
 * Elimina el antipatrón de cajas anidadas (card-in-a-card) dentro de <Card>.
 */
export function KpiStrip({
  items,
  columns,
  className = "",
}: KpiStripProps) {
  const colCount: 2 | 3 | 4 =
    columns ?? (items.length === 2 ? 2 : items.length >= 4 ? 4 : 3);

  return (
    <div
      className={`grid ${GRID_COLS[colCount]} divide-y divide-zinc-100 border-y border-zinc-100 py-3.5 sm:divide-y-0 sm:divide-x dark:divide-[#24283b] dark:border-[#24283b] ${className}`}
    >
      {items.map((item, idx) => {
        const variant = item.variant ?? "default";
        const Icon = item.icon;

        return (
          <div
            key={item.key ?? `${item.title}-${idx}`}
            className="flex flex-col justify-between py-2.5 first:pt-0 last:pb-0 sm:py-0 sm:px-4 sm:first:pl-0 sm:last:pr-0 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {item.title}
              </span>
              {Icon && (
                <Icon
                  className={`size-3.5 shrink-0 ${STRIP_ICON_STYLES[variant]}`}
                />
              )}
            </div>

            <div className="mt-1.5 min-w-0">
              <div
                className={`truncate font-mono text-base sm:text-lg font-bold tracking-tight tabular-nums ${STRIP_VALUE_STYLES[variant]}`}
              >
                {item.value}
              </div>
              {item.subtitle ? (
                <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 break-words">
                  {item.subtitle}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

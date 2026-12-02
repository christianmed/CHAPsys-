import React, { type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";

export type TabItem = {
  key: string;
  label: ReactNode;
  icon?: LucideIcon;
  badge?: ReactNode | ((isActive: boolean) => ReactNode);
};

export type TabsProps = {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
  size?: "sm" | "md";
  variant?: "pills" | "segmented";
};

/**
 * Conmutador horizontal de pestañas canónico para filtros, columnas Kanban y selectores de período.
 * Soporta modo 'pills' (píldoras individuales) y modo 'segmented' (control segmentado unificado).
 * Incluye scroll táctil nativo sin barras invasivas, active:scale-[0.97] y touch-action: manipulation.
 */
export function Tabs({
  items,
  activeKey,
  onChange,
  className = "",
  size = "md",
  variant = "pills",
}: TabsProps) {
  const sizeClasses = {
    sm: "h-7 px-2.5 text-[11px]",
    md: "h-8 px-3.5 text-xs",
  }[size];

  if (variant === "segmented") {
    return (
      <div
        role="tablist"
        className={`flex flex-wrap sm:inline-flex sm:flex-nowrap items-center gap-1 rounded-xl border border-zinc-200/80 bg-zinc-100/90 p-1 min-w-0 max-w-full dark:border-[#24283b] dark:bg-[#16161e] ${className}`}
      >
        {items.map((tab) => {
          const isActive = tab.key === activeKey;
          const Icon = tab.icon;
          const badgeNode =
            typeof tab.badge === "function" ? tab.badge(isActive) : tab.badge;

          return (
            <button
              key={tab.key}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onChange(tab.key)}
              className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-150 touch-manipulation active:scale-[0.97] ${sizeClasses} ${
                isActive
                  ? "bg-zinc-900 font-semibold text-white shadow-xs dark:border dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc]"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-[#f8fafc]"
              }`}
            >
              {Icon && <Icon className="size-3.5 shrink-0" />}
              <span className="truncate">{tab.label}</span>
              {badgeNode && <span className="ml-0.5 shrink-0">{badgeNode}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={`flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none min-w-0 max-w-full ${className}`}
    >
      {items.map((tab) => {
        const isActive = tab.key === activeKey;
        const Icon = tab.icon;
        const badgeNode =
          typeof tab.badge === "function" ? tab.badge(isActive) : tab.badge;

        return (
          <button
            key={tab.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg font-semibold transition-all duration-150 touch-manipulation active:scale-[0.97] ${sizeClasses} ${
              isActive
                ? "bg-zinc-900 text-white shadow-xs dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc]"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-[#16161e] dark:text-zinc-300 dark:hover:bg-[#1f202c]"
            }`}
          >
            {Icon && <Icon className="size-3.5 shrink-0" />}
            <span className="truncate">{tab.label}</span>
            {badgeNode && <span className="ml-0.5 shrink-0">{badgeNode}</span>}
          </button>
        );
      })}
    </div>
  );
}

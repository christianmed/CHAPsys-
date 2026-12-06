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

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (items.length === 0) return;
    const currentIdx = items.findIndex((t) => t.key === activeKey);
    let nextIdx = -1;

    if (e.key === "ArrowRight") {
      nextIdx = currentIdx < items.length - 1 ? currentIdx + 1 : 0;
    } else if (e.key === "ArrowLeft") {
      nextIdx = currentIdx > 0 ? currentIdx - 1 : items.length - 1;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = items.length - 1;
    }

    if (nextIdx >= 0) {
      e.preventDefault();
      onChange(items[nextIdx].key);
      const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons[nextIdx]?.focus();
    }
  };

  if (variant === "segmented") {
    return (
      <div
        role="tablist"
        onKeyDown={handleKeyDown}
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
              className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium transition-[transform,background-color,border-color,color] duration-150 ease-out touch-manipulation active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${sizeClasses} ${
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
      onKeyDown={handleKeyDown}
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
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-out touch-manipulation active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${sizeClasses} ${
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

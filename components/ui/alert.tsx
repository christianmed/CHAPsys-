import React, { type ReactNode } from "react";
import { type LucideIcon, Info, AlertTriangle, AlertCircle, CheckCircle } from "lucide-react";

export type AlertVariant = "info" | "warning" | "danger" | "success";

export type AlertProps = {
  title?: string;
  children: ReactNode;
  icon?: LucideIcon;
  variant?: AlertVariant;
  className?: string;
};

const ALERT_STYLES: Record<
  AlertVariant,
  {
    container: string;
    icon: LucideIcon;
    iconClass: string;
    titleClass: string;
    textClass: string;
  }
> = {
  info: {
    container: "border-blue-200 bg-blue-50/80 dark:border-blue-900/50 dark:bg-blue-950/30",
    icon: Info,
    iconClass: "text-[#3b5998] dark:text-[#7aa2f7]",
    titleClass: "text-blue-950 dark:text-[#7aa2f7]",
    textClass: "text-blue-900 dark:text-zinc-200",
  },
  warning: {
    container: "border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30",
    icon: AlertTriangle,
    iconClass: "text-amber-700 dark:text-[#e0af68]",
    titleClass: "text-amber-950 dark:text-[#e0af68]",
    textClass: "text-amber-900 dark:text-zinc-200",
  },
  danger: {
    container: "border-rose-200 bg-rose-50/80 dark:border-rose-900/50 dark:bg-rose-950/30",
    icon: AlertCircle,
    iconClass: "text-rose-700 dark:text-[#f7768e]",
    titleClass: "text-rose-950 dark:text-[#f7768e]",
    textClass: "text-rose-900 dark:text-zinc-200",
  },
  success: {
    container: "border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/50 dark:bg-emerald-950/30",
    icon: CheckCircle,
    iconClass: "text-emerald-700 dark:text-[#9ece6a]",
    titleClass: "text-emerald-950 dark:text-[#9ece6a]",
    textClass: "text-emerald-900 dark:text-zinc-200",
  },
};

/**
 * Banner de notificación o advertencia canónico con semántica y micro-bordes sutiles.
 */
export function Alert({
  title,
  children,
  icon: CustomIcon,
  variant = "info",
  className = "",
}: AlertProps) {
  const config = ALERT_STYLES[variant];
  const Icon = CustomIcon || config.icon;

  return (
    <div
      role="alert"
      className={`rounded-2xl border p-4 shadow-xs transition-colors ${config.container} ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 size-5 shrink-0 ${config.iconClass}`} />
        <div className="space-y-0.5 min-w-0">
          {title && (
            <p className={`text-xs font-bold leading-tight break-words ${config.titleClass}`}>
              {title}
            </p>
          )}
          <div className={`text-xs leading-relaxed break-words ${config.textClass}`}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";
import { Card } from "./card";
import { Button } from "./button";

export type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  actionIcon?: LucideIcon;
  onAction?: () => void;
  className?: string;
};

/**
 * Estado vacío canónico de APSys dentro de un contenedor neutro `<Card>` punteado.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  actionIcon,
  onAction,
  className = "",
}: EmptyStateProps) {
  return (
    <Card
      className={`flex flex-col items-center justify-center border-dashed p-10 sm:p-12 text-center ${className}`}
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 dark:bg-[#1f202c] dark:text-[#7aa2f7]">
        <Icon className="size-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
      ) : null}
      {actionLabel && (actionHref || onAction) ? (
        <Button
          href={actionHref}
          onClick={onAction}
          variant="primary"
          size="md"
          icon={actionIcon}
          className="mt-5"
        >
          {actionLabel}
        </Button>
      ) : null}
    </Card>
  );
}

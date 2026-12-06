import React, { useId, type ReactNode } from "react";

export type SectionHeaderVariant = "default" | "subtle" | "form";

export interface SectionHeaderProps {
  /**
   * Título de la sección. Puede ser string o ReactNode (incluyendo iconos).
   */
  title: ReactNode;
  /**
   * Subtítulo descriptivo secundario opcional.
   */
  subtitle?: ReactNode;
  /**
   * Badge o contador numérico de apoyo junto al título.
   */
  badge?: ReactNode;
  /**
   * Elemento o botón de acción alineado a la derecha.
   */
  action?: ReactNode;
  /**
   * Nivel de encabezado HTML para accesibilidad y jerarquía (h2 por defecto, h3 para subsecciones).
   */
  level?: 2 | 3;
  /**
   * Identificador único para asociar con aria-labelledby.
   */
  id?: string;
  /**
   * Variante visual: 'default' (uppercase tenue para bloques principales) o 'subtle' (peso intermedio para columnas secundarias).
   */
  variant?: SectionHeaderVariant;
  /**
   * Clases adicionales para la cabecera.
   */
  className?: string;
}

export interface SectionProps extends Omit<SectionHeaderProps, "className"> {
  /**
   * Contenido hijo de la sección.
   */
  children: ReactNode;
  /**
   * Clases de espaciado o layout aplicables al contenedor semántico <section>.
   */
  className?: string;
  /**
   * Clases opcionales para el contenedor interno del contenido hijo.
   */
  contentClassName?: string;
}

/**
 * Primitiva atómica de encabezado de sección.
 * Garantiza ritmo vertical estricto (10px a 12px entre título y contenido)
 * y flexibilidad responsive en teléfonos móviles evitando desbordes.
 */
export function SectionHeader({
  title,
  subtitle,
  badge,
  action,
  level = 2,
  id,
  variant = "default",
  className = "",
  ...props
}: SectionHeaderProps & Omit<React.HTMLAttributes<HTMLDivElement>, "title">) {
  const HeadingTag = level === 3 ? "h3" : "h2";

  const titleStyles =
    variant === "form"
      ? "text-base font-semibold text-zinc-900 dark:text-zinc-50"
      : variant === "subtle"
        ? "text-xs font-bold text-zinc-800 dark:text-zinc-200"
        : "text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500";

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 mb-2.5 sm:mb-3 ${className}`}
      {...props}
    >
      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <HeadingTag id={id} className={`inline-flex items-center gap-2 ${titleStyles}`}>
            {title}
          </HeadingTag>
          {badge ? <div className="shrink-0">{badge}</div> : null}
        </div>
        {subtitle ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        ) : null}
      </div>

      {action ? (
        <div className="shrink-0 flex items-center gap-2">{action}</div>
      ) : null}
    </div>
  );
}

/**
 * Contenedor de sección estructurado.
 * Envuelve el elemento semántico <section> con accesibilidad automática (aria-labelledby)
 * y ritmo visual garantizado.
 */
export function Section({
  title,
  subtitle,
  badge,
  action,
  level = 2,
  id,
  variant = "default",
  children,
  className = "",
  contentClassName = "",
  ...props
}: SectionProps & Omit<React.HTMLAttributes<HTMLElement>, "title">) {
  const generatedId = useId();
  const headingId = id ? `${id}-heading` : `sec-heading-${generatedId}`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`space-y-0 ${className}`}
      {...props}
    >
      <SectionHeader
        id={headingId}
        title={title}
        subtitle={subtitle}
        badge={badge}
        action={action}
        level={level}
        variant={variant}
      />
      <div className={contentClassName}>{children}</div>
    </section>
  );
}

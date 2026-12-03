import { Pencil, Plus, Tag } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";

/**
 * Catálogo de servicios (RF-04/T-007b): listado completo ordenado por `orden`
 * y nombre, con badge de estado. Solo el perfil gerencial administra: ve el
 * alta y abre cada fila para editar (incluida la baja lógica vía `activo`).
 */
export const instant = false;

export default async function ServiciosPage() {
  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const esGerencial = perfil?.rol === "gerencial";

  const { data: servicios } = await supabase
    .from("servicios")
    .select("id,nombre,activo,orden")
    .order("orden", { ascending: true })
    .order("nombre");

  const lista = servicios ?? [];

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Catálogo de Servicios"
          description="Servicios de impresión, acabados y orden en comandas de taller."
          actions={
            esGerencial ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  href="/dashboard/rotacion"
                  variant="outline"
                  size="md"
                >
                  Rotación
                </Button>
                <Button
                  href="/servicios/nuevo"
                  variant="primary"
                  size="md"
                  icon={Plus}
                >
                  Nuevo Servicio
                </Button>
              </div>
            ) : null
          }
        />

        {esGerencial ? null : (
          <Alert variant="info">
            Solo la gerencia administra el catálogo de servicios.
          </Alert>
        )}

        {lista.length > 0 ? (
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 sm:px-6 py-4 dark:border-[#24283b]">
              <div>
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Servicios en Catálogo ({lista.length})
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Ordenados por prioridad numérica en comandas y formularios
                </p>
              </div>
              <span className="hidden sm:inline font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {lista.filter((s) => s.activo).length} activos
              </span>
            </div>

            {/* Vista Móvil en Tarjetas (< md) */}
            <ul className="divide-y divide-zinc-200 md:hidden dark:divide-[#24283b]">
              {lista.map((servicio) => (
                <li key={servicio.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-zinc-100 font-mono text-xs font-bold tabular-nums text-zinc-700 dark:bg-[#1f202c] dark:text-zinc-300">
                        {servicio.orden}
                      </span>
                      <p className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        {servicio.nombre}
                      </p>
                    </div>
                    <Badge variant={servicio.activo ? "success" : "neutral"} size="sm">
                      {servicio.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </div>

                  {esGerencial && (
                    <Button
                      href={`/servicios/${servicio.id}`}
                      variant="outline"
                      size="sm"
                      icon={Pencil}
                    >
                      Editar
                    </Button>
                  )}
                </li>
              ))}
            </ul>

            {/* Tabla Escritorio (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300">
                  <tr>
                    <th className="w-28 px-6 py-3.5">Prioridad</th>
                    <th className="px-6 py-3.5">Servicio</th>
                    <th className="px-6 py-3.5 text-center">Estado</th>
                    {esGerencial && <th className="px-6 py-3.5 text-right">Acción</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-[#24283b]">
                  {lista.map((servicio) => (
                    <tr
                      key={servicio.id}
                      className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-[#1f202c]/50"
                    >
                      <td className="px-6 py-4">
                        <span className="inline-flex min-w-7 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-zinc-700 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-300">
                          #{servicio.orden}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                        {esGerencial ? (
                          <Link
                            href={`/servicios/${servicio.id}`}
                            className="hover:underline"
                          >
                            {servicio.nombre}
                          </Link>
                        ) : (
                          servicio.nombre
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Badge variant={servicio.activo ? "success" : "neutral"}>
                          {servicio.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </td>
                      {esGerencial && (
                        <td className="px-6 py-4 text-right">
                          <Button
                            href={`/servicios/${servicio.id}`}
                            variant="outline"
                            size="sm"
                            icon={Pencil}
                          >
                            Editar
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <EmptyState
            icon={Tag}
            title="Aún no hay servicios registrados"
            description="Crea categorías de trabajo para seleccionarlas en nuevas órdenes."
            actionLabel={esGerencial ? "Nuevo Servicio" : undefined}
            actionHref={esGerencial ? "/servicios/nuevo" : undefined}
            actionIcon={Plus}
          />
        )}
      </div>
    </AuthenticatedShell>
  );
}

"use client";

import {
  ArrowLeft,
  ChevronRight,
  Layers,
  Plus,
  Search,
  Tag,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { Tabs } from "@/components/ui/tabs";
import { ServicioForm, type ServicioExistente } from "./servicio-form";

export type ServicioDirectorioItem = ServicioExistente & {
  pedidosAsociados: number;
};

type Props = {
  serviciosIniciales: ServicioDirectorioItem[];
  esGerencial: boolean;
  servicioInicialId?: string;
};

type FiltroEstadoServicio = "todos" | "activos" | "inactivos";

/**
 * Catálogo de Servicios en patrón Master-Detail 5:7 homologado con
 * `/pedidos` y `/clientes`.
 * - Panel izquierdo (col-span-5): listado priorizado por `#orden` con búsqueda y filtro de estado.
 * - Panel derecho (col-span-7): inspector con métricas de uso y formulario inline (gerencial)
 *   o ficha de solo lectura (operativo).
 */
export function ServiciosDirectorioView({
  serviciosIniciales,
  esGerencial,
  servicioInicialId,
}: Props) {
  const [servicios, setServicios] =
    useState<ServicioDirectorioItem[]>(serviciosIniciales);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] =
    useState<FiltroEstadoServicio>("todos");
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(() => {
    if (
      servicioInicialId &&
      serviciosIniciales.some((s) => s.id === servicioInicialId)
    ) {
      return servicioInicialId;
    }
    return serviciosIniciales[0]?.id ?? null;
  });
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState(
    Boolean(
      servicioInicialId &&
        serviciosIniciales.some((s) => s.id === servicioInicialId),
    ),
  );
  const scrollListaRef = useRef(0);

  const serviciosOrdenados = useMemo(() => {
    return [...servicios].sort((a, b) => {
      if (a.orden !== b.orden) return a.orden - b.orden;
      return a.nombre.localeCompare(b.nombre, "es");
    });
  }, [servicios]);

  const totalServicios = serviciosOrdenados.length;
  const totalActivos = serviciosOrdenados.filter((s) => s.activo).length;
  const totalInactivos = totalServicios - totalActivos;

  const serviciosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    return serviciosOrdenados.filter((s) => {
      if (filtroEstado === "activos" && !s.activo) return false;
      if (filtroEstado === "inactivos" && s.activo) return false;
      if (!termino) return true;
      return (
        s.nombre.toLowerCase().includes(termino) ||
        String(s.orden).includes(termino) ||
        `#${s.orden}`.includes(termino)
      );
    });
  }, [serviciosOrdenados, filtroEstado, busqueda]);

  const servicioActivo = useMemo(() => {
    if (serviciosFiltrados.length === 0) return null;
    return (
      serviciosFiltrados.find((s) => s.id === seleccionadoId) ??
      serviciosFiltrados[0]
    );
  }, [serviciosFiltrados, seleccionadoId]);

  const handleSeleccionar = (id: string) => {
    if (typeof window !== "undefined") {
      scrollListaRef.current = window.scrollY;
    }
    setSeleccionadoId(id);
    setMostrarDetalleMovil(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.scrollTo?.({ top: 0, behavior: "smooth" });
    }
  };

  const handleVolverLista = () => {
    setMostrarDetalleMovil(false);
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        window.scrollTo?.({ top: scrollListaRef.current, behavior: "instant" });
      });
    }
  };

  const handleGuardado = (actualizado: ServicioExistente) => {
    setServicios((prev) =>
      prev.map((item) =>
        item.id === actualizado.id ? { ...item, ...actualizado } : item,
      ),
    );
  };

  const handleEliminado = (idEliminado: string) => {
    setServicios((prev) => {
      const restantes = prev.filter((item) => item.id !== idEliminado);
      if (seleccionadoId === idEliminado) {
        setSeleccionadoId(restantes[0]?.id ?? null);
        setMostrarDetalleMovil(false);
      }
      return restantes;
    });
  };

  if (totalServicios === 0) {
    return (
      <EmptyState
        icon={Tag}
        title="Aún no hay servicios registrados"
        description="Crea categorías de trabajo para seleccionarlas en nuevas órdenes."
        actionLabel={esGerencial ? "Nuevo Servicio" : undefined}
        actionHref={esGerencial ? "/servicios/nuevo" : undefined}
        actionIcon={Plus}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Barra de búsqueda y pestañas segmentadas */}
      <div className="space-y-3">
        <Input
          type="search"
          icon={Search}
          enterKeyHint="search"
          aria-label="Buscar servicio en el catálogo"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar servicio o prioridad..."
          sizeVariant="lg"
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center overflow-x-auto py-1 scrollbar-none min-w-0 max-w-full">
            <Tabs
              variant="segmented"
              size="md"
              activeKey={filtroEstado}
              onChange={(key) => setFiltroEstado(key as FiltroEstadoServicio)}
              items={[
                {
                  key: "todos",
                  label: "Todos",
                  badge: (isActive) => (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs dark:bg-[#1f202c] dark:border-[#2f3654] dark:text-[#f8fafc]"
                      }`}
                    >
                      {totalServicios}
                    </span>
                  ),
                },
                {
                  key: "activos",
                  label: "Activos",
                  badge: (isActive) => (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-[#9ece6a]"
                      }`}
                    >
                      {totalActivos}
                    </span>
                  ),
                },
                {
                  key: "inactivos",
                  label: "Inactivos",
                  badge: (isActive) => (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-zinc-200 text-zinc-700 dark:bg-[#24283b] dark:text-zinc-300"
                      }`}
                    >
                      {totalInactivos}
                    </span>
                  ),
                },
              ]}
            />
          </div>

          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
            Mostrando {serviciosFiltrados.length} de {totalServicios} servicios
          </span>
        </div>
      </div>

      {serviciosFiltrados.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="Sin coincidencias en el catálogo"
          description={
            busqueda
              ? `No encontramos servicios que coincidan con "${busqueda}".`
              : "No hay servicios bajo el estado seleccionado."
          }
          actionLabel="Mostrar todos"
          onAction={() => {
            setBusqueda("");
            setFiltroEstado("todos");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* PANEL IZQUIERDO (Master 5/12) */}
          <section
            aria-label="Lista de servicios del catálogo"
            className={`lg:col-span-5 space-y-2.5 ${
              mostrarDetalleMovil ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Catálogo ({serviciosFiltrados.length})
              </p>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Ordenado por prioridad
              </span>
            </div>

            <div className="space-y-2">
              {serviciosFiltrados.map((servicio) => {
                const estaSeleccionado = servicioActivo?.id === servicio.id;
                return (
                  <button
                    key={servicio.id}
                    type="button"
                    aria-current={estaSeleccionado ? "true" : undefined}
                    onClick={() => handleSeleccionar(servicio.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,box-shadow] duration-150 touch-manipulation active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                      estaSeleccionado
                        ? "border-zinc-900 bg-zinc-50/70 ring-1 ring-zinc-900 shadow-xs dark:border-[#7aa2f7] dark:bg-[#1f202c]/80 dark:ring-[#7aa2f7]/50"
                        : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654] dark:hover:bg-[#1f202c]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex h-8 min-w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 px-2 font-mono text-xs font-bold tabular-nums text-zinc-700 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-300">
                          #{servicio.orden}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-zinc-900 dark:text-[#f8fafc]">
                            {servicio.nombre}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                            <Layers aria-hidden="true" className="size-3 shrink-0" />
                            <span>
                              {servicio.pedidosAsociados === 0
                                ? "Sin órdenes vinculadas"
                                : `${servicio.pedidosAsociados} ${
                                    servicio.pedidosAsociados === 1
                                      ? "orden vinculada"
                                      : "órdenes vinculadas"
                                  }`}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={servicio.activo ? "success" : "neutral"}
                          size="sm"
                        >
                          {servicio.activo ? "Activo" : "Inactivo"}
                        </Badge>
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 text-zinc-400 dark:text-zinc-500"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PANEL DERECHO (Inspector 7/12) */}
          <section
            aria-label="Inspector del servicio seleccionado"
            className={`lg:col-span-7 lg:sticky lg:top-24 ${
              mostrarDetalleMovil ? "block" : "hidden lg:block"
            }`}
          >
            {/* Botón de retorno móvil */}
            <div className="mb-3 lg:hidden">
              <button
                type="button"
                onClick={handleVolverLista}
                aria-label="Volver a catálogo de servicios"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition active:scale-[0.97] dark:border-[#24283b] dark:bg-[#1a1b26] dark:text-zinc-200"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                <span>Volver a catálogo de servicios</span>
              </button>
            </div>

            {servicioActivo ? (
              <Card className="p-5 sm:p-6 space-y-6">
                {/* Encabezado del inspector */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-[#24283b]">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-zinc-700 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-300">
                        Prioridad #{servicioActivo.orden}
                      </span>
                      <Badge
                        variant={servicioActivo.activo ? "success" : "neutral"}
                        size="sm"
                      >
                        {servicioActivo.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                    <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-[#f8fafc] break-words">
                      {servicioActivo.nombre}
                    </h2>
                  </div>
                </div>

                {/* Franja KPI plana (cero card-in-a-card) */}
                <KpiStrip
                  columns={3}
                  items={[
                    {
                      title: "Prioridad",
                      value: `#${servicioActivo.orden}`,
                      subtitle: "Posición en comandas",
                    },
                    {
                      title: "Disponibilidad",
                      value: servicioActivo.activo ? "Activo" : "Oculto",
                      subtitle: servicioActivo.activo
                        ? "Visible al crear órdenes"
                        : "Baja lógica aplicada",
                      variant: servicioActivo.activo ? "success" : "default",
                    },
                    {
                      title: "Órdenes vinculadas",
                      value: String(servicioActivo.pedidosAsociados),
                      subtitle:
                        servicioActivo.pedidosAsociados > 0
                          ? "Protegido contablemente"
                          : "Eliminable sin impacto",
                    },
                  ]}
                />

                {/* Editor inline para gerencia o vista informativa para operativo */}
                {esGerencial ? (
                  <div className="pt-1">
                    <ServicioForm
                      key={`${servicioActivo.id}-${servicioActivo.nombre}-${servicioActivo.orden}-${servicioActivo.activo}`}
                      modo="editar"
                      modoInline
                      servicio={{
                        id: servicioActivo.id,
                        nombre: servicioActivo.nombre,
                        orden: servicioActivo.orden,
                        activo: servicioActivo.activo,
                      }}
                      pedidosAsociados={servicioActivo.pedidosAsociados}
                      onGuardado={handleGuardado}
                      onEliminado={handleEliminado}
                    />
                  </div>
                ) : (
                  <Alert variant="info">
                    Solo el perfil gerencial puede modificar la prioridad, el nombre o la disponibilidad de este servicio.
                  </Alert>
                )}
              </Card>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

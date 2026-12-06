"use client";

import React, { useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Package,
  Plus,
  SearchX,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  Layers,
  Filter,
} from "lucide-react";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section";
import { CursorPagination } from "@/components/ui/cursor-pagination";
import { PedidosBuscador } from "./pedidos-buscador";
import {
  PedidoDetalleVivo,
  type PedidoDirectorioItem,
} from "./pedido-detalle-vivo";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import { formatearMonedaUSD, redondearMonedaHalfUp } from "@/lib/moneda";
import { ESTADOS_METADATA, type EstadoPedido } from "@/lib/pedidos/estados";

type Props = {
  pedidos: PedidoDirectorioItem[];
  q: string;
  estadoInicial?: string;
  pedidoInicialId?: string | null;
  conteosServidor?: Record<string, number>;
  rolUsuario: string;
  cursorActivo: string | number | null;
  siguienteCursor: string | number | null;
};

export function PedidosDirectorioView({
  pedidos,
  q,
  estadoInicial = "todos",
  pedidoInicialId = null,
  conteosServidor,
  rolUsuario,
  cursorActivo,
  siguienteCursor,
}: Props) {
  const router = useRouter();
  const scrollListaRef = useRef<number>(0);

  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState<string | null>(
    pedidoInicialId && pedidos.some((p) => p.id === pedidoInicialId)
      ? pedidoInicialId
      : pedidos.length > 0
        ? pedidos[0].id
        : null,
  );
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState<boolean>(
    Boolean(pedidoInicialId),
  );
  const [filtroEstado, setFiltroEstado] = useState<string>(estadoInicial);
  const [prevEstadoInicial, setPrevEstadoInicial] = useState<string>(estadoInicial);

  if (estadoInicial !== prevEstadoInicial) {
    setPrevEstadoInicial(estadoInicial);
    setFiltroEstado(estadoInicial);
  }

  // Conteo dinámico por estado (usa conteos globales de servidor cuando existen)
  const conteos = useMemo(() => {
    if (conteosServidor) return conteosServidor;
    const counts: Record<string, number> = {
      todos: pedidos.length,
      recibido: 0,
      en_produccion: 0,
      listo: 0,
      entregado: 0,
    };
    for (const p of pedidos) {
      if (counts[p.estado] !== undefined) {
        counts[p.estado]++;
      }
    }
    return counts;
  }, [pedidos, conteosServidor]);

  // Filtrado reactivo en memoria (instantáneo en cliente + sincronización con servidor)
  const pedidosFiltrados = useMemo(() => {
    if (filtroEstado === "todos") return pedidos;
    return pedidos.filter((p) => p.estado === filtroEstado);
  }, [pedidos, filtroEstado]);

  // Selección activa coherente
  const pedidoSeleccionado = useMemo(() => {
    if (!pedidoSeleccionadoId) return pedidosFiltrados[0] ?? null;
    const encontrado = pedidosFiltrados.find((p) => p.id === pedidoSeleccionadoId);
    return encontrado ?? pedidosFiltrados[0] ?? null;
  }, [pedidosFiltrados, pedidoSeleccionadoId]);

  const cambiarFiltroEstado = (nuevoEstado: string) => {
    setFiltroEstado(nuevoEstado);
    if (conteosServidor) {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (nuevoEstado !== "todos") params.set("estado", nuevoEstado);
      const qs = params.toString();
      router.replace?.(qs ? `/pedidos?${qs}` : "/pedidos");
    }
  };

  const handleSeleccionarPedido = (id: string) => {
    if (typeof window !== "undefined") {
      scrollListaRef.current = window.scrollY;
    }
    setPedidoSeleccionadoId(id);
    setMostrarDetalleMovil(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  const handleVolverListaMovil = () => {
    setMostrarDetalleMovil(false);
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        window.scrollTo({
          top: scrollListaRef.current,
          behavior: "instant" as ScrollBehavior,
        });
      });
    }
  };

  const tabItems: TabItem[] = [
    {
      key: "todos",
      label: "Todos",
      badge: (isActive) => (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
            isActive
              ? "bg-white/20 text-white"
              : "bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs dark:bg-[#1f202c] dark:border-[#2f3654] dark:text-[#f8fafc]"
          }`}
        >
          {conteos.todos}
        </span>
      ),
    },
    {
      key: "recibido",
      label: "Recibidos",
      badge: (isActive) => (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
            isActive
              ? "bg-white/20 text-white"
              : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-[#7aa2f7]"
          }`}
        >
          {conteos.recibido}
        </span>
      ),
    },
    {
      key: "en_produccion",
      label: "En Producción",
      badge: (isActive) => (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
            isActive
              ? "bg-white/20 text-white"
              : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-[#e0af68]"
          }`}
        >
          {conteos.en_produccion}
        </span>
      ),
    },
    {
      key: "listo",
      label: "Listos",
      badge: (isActive) => (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
            isActive
              ? "bg-white/20 text-white"
              : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-[#9ece6a]"
          }`}
        >
          {conteos.listo}
        </span>
      ),
    },
    {
      key: "entregado",
      label: "Entregados",
      badge: (isActive) => (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
            isActive
              ? "bg-white/20 text-white"
              : "bg-zinc-200/80 text-zinc-900 border border-zinc-300/60 dark:bg-[#2f3654]/60 dark:text-zinc-200 dark:border-[#2f3654]"
          }`}
        >
          {conteos.entregado}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Barra de Filtros Operativos y Buscador Superior */}
      <div className="flex flex-col gap-4">
        {/* BUSCADOR CON SOPORTE PARA ESCÁNER USB */}
        <section aria-label="Búsqueda de pedidos">
          <PedidosBuscador valorInicial={q} />
        </section>

        {/* Pestañas Segmentadas de Filtro de Estados */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <Tabs
            items={tabItems}
            activeKey={filtroEstado}
            onChange={cambiarFiltroEstado}
            variant="segmented"
            size="md"
          />

          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums hidden sm:inline-block shrink-0">
            Mostrando {pedidosFiltrados.length} de {conteos.todos ?? pedidos.length} órdenes
          </span>
        </div>
      </div>

      {/* CASO: LISTA VACÍA POR BÚSQUEDA O SIN PEDIDOS */}
      {pedidos.length === 0 && filtroEstado === "todos" ? (
        q ? (
          <EmptyState
            icon={SearchX}
            title="No se encontraron pedidos"
            description={`No hay órdenes que coincidan con el criterio "${q}".`}
            actionLabel="Ver todos los pedidos"
            actionHref="/pedidos"
          />
        ) : (
          <EmptyState
            icon={Package}
            title="No hay pedidos registrados"
            description="Comienza registrando la primera orden de trabajo."
            actionLabel="Nueva Orden"
            actionHref="/pedidos/nuevo"
            actionIcon={Plus}
          />
        )
      ) : pedidosFiltrados.length === 0 ? (
        <EmptyState
          icon={Filter}
          title={`Sin órdenes en estado "${ESTADOS_METADATA[filtroEstado as EstadoPedido]?.label ?? filtroEstado}"`}
          description="Ningún pedido coincide con este filtro operativo."
          actionLabel="Ver todas las órdenes"
          onAction={() => cambiarFiltroEstado("todos")}
        />
      ) : (
        /* VISTA DIVIDIDA ASIMÉTRICA MASTER-DETAIL 5:7 */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (5 COLUMNAS): LISTADO SELECCIONABLE */}
          <div
            className={`lg:col-span-5 ${
              mostrarDetalleMovil ? "hidden lg:block" : "block"
            }`}
          >
            <SectionHeader
              className="px-1"
              title={`Órdenes de Trabajo (${pedidosFiltrados.length})`}
              action={
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  Toca para abrir ficha viva
                </span>
              }
            />

            <div className="space-y-2 max-h-[640px] overflow-y-auto scrollbar-none pr-1">
              {pedidosFiltrados.map((pedido) => {
                const esSeleccionado = pedido.id === pedidoSeleccionado?.id;
                const clienteData = Array.isArray(pedido.clientes)
                  ? pedido.clientes[0]
                  : pedido.clientes;

                const tasaObj = pedido.tasas_cambio as {
                  valor_bs_por_usd?: number | string;
                } | null;
                const tasaValor = Number(tasaObj?.valor_bs_por_usd) || 40.0;

                const listaPagos = Array.isArray(pedido.pagos) ? pedido.pagos : [];
                const totalPagadoUsd = listaPagos.reduce((acc, p) => {
                  const monto = Number(p.monto) || 0;
                  if (p.moneda === "USD") return acc + monto;
                  return acc + monto / tasaValor;
                }, 0);

                const totalUsd = redondearMonedaHalfUp(Number(pedido.total_usd) || 0);
                const saldoUsd = Math.max(
                  0,
                  redondearMonedaHalfUp(totalUsd - totalPagadoUsd),
                );

                const esPagado = saldoUsd === 0 && totalUsd > 0;
                const tieneAbonoParcial = totalPagadoUsd > 0 && saldoUsd > 0;
                const fecha = formatearFechaHoraCaracas(pedido.creado_en);
                const metaEstado = ESTADOS_METADATA[pedido.estado as EstadoPedido];
                const badgeVariant =
                  pedido.estado === "listo"
                    ? "success"
                    : pedido.estado === "en_produccion"
                      ? "warning"
                      : pedido.estado === "recibido"
                        ? "info"
                        : pedido.estado === "cancelado"
                          ? "danger"
                          : "neutral";

                return (
                  <button
                    key={pedido.id}
                    type="button"
                    aria-current={esSeleccionado ? "true" : undefined}
                    onClick={() => handleSeleccionarPedido(pedido.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-[transform,background-color,border-color] duration-150 touch-manipulation min-h-[60px] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                      esSeleccionado
                        ? "border-[#5a82d6] bg-[#f0f4fc]/70 dark:border-[#7aa2f7] dark:bg-[#1f202c] shadow-xs"
                        : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654]"
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      {/* Fila 1: Número, Estado y Total */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-sm font-black tabular-nums text-zinc-900 dark:text-zinc-50">
                            #{pedido.numero_orden}
                          </span>
                          {metaEstado && (
                            <Badge variant={badgeVariant} size="sm">
                              {metaEstado.label}
                            </Badge>
                          )}
                          {pedido.anulado && (
                            <Badge variant="danger" size="sm">
                              Anulada
                            </Badge>
                          )}
                        </div>

                        <span className="font-mono font-bold tabular-nums text-xs text-zinc-900 dark:text-zinc-100 shrink-0">
                          {formatearMonedaUSD(totalUsd)}
                        </span>
                      </div>

                      {/* Fila 2: Cliente y Estado de Pago */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <p className="font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[180px] sm:max-w-[220px]">
                          {clienteData?.nombre ?? "Sin cliente"}
                        </p>

                        <div className="shrink-0 text-[10px]">
                          {esPagado ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-[#9ece6a]">
                              <CheckCircle2 className="size-3" />
                              Pagado
                            </span>
                          ) : tieneAbonoParcial ? (
                            <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-amber-700 dark:text-[#e0af68]">
                              <AlertTriangle className="size-3" />
                              Resta {formatearMonedaUSD(saldoUsd)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium tabular-nums text-rose-700 dark:text-[#f7768e]">
                              <DollarSign className="size-3" />
                              Resta {formatearMonedaUSD(saldoUsd)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Fila 3: Fecha y Renglones */}
                      <div className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          {fecha}
                        </span>
                        {pedido.pedido_items && pedido.pedido_items.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Layers className="size-3" />
                            {pedido.pedido_items.length}{" "}
                            {pedido.pedido_items.length === 1 ? "ítem" : "ítems"}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Paginación por Cursor al pie de la columna izquierda */}
            <div className="pt-3">
              <CursorPagination
                baseUrl="/pedidos"
                searchParams={{
                  q,
                  estado: filtroEstado !== "todos" ? filtroEstado : undefined,
                }}
                cursorActivo={cursorActivo}
                siguienteCursor={siguienteCursor}
                totalEnPagina={pedidos.length}
              />
            </div>
          </div>

          {/* COLUMNA DERECHA (7 COLUMNAS): FICHA VIVA DE LA ORDEN SELECCIONADA */}
          <div
            className={`lg:col-span-7 ${
              mostrarDetalleMovil ? "block" : "hidden lg:block"
            }`}
          >
            <PedidoDetalleVivo
              pedido={pedidoSeleccionado}
              rolUsuario={rolUsuario}
              onVolverMovil={handleVolverListaMovil}
            />
          </div>
        </div>
      )}
    </div>
  );
}

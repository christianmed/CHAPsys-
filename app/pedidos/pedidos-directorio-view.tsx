"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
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
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section";
import { CursorPagination } from "@/components/ui/cursor-pagination";
import { PedidosBuscador } from "./pedidos-buscador";
import {
  PedidoDetalleVivo,
  type PedidoDirectorioItem,
} from "./pedido-detalle-vivo";
import { ESTADO_CONFIG } from "./estado-control";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import { type EstadoPedido } from "@/lib/pedidos/estados";

type Props = {
  pedidos: PedidoDirectorioItem[];
  q: string;
  rolUsuario: string;
  cursorActivo: string | number | null;
  siguienteCursor: string | number | null;
};

export function PedidosDirectorioView({
  pedidos,
  q,
  rolUsuario,
  cursorActivo,
  siguienteCursor,
}: Props) {
  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState<string | null>(
    pedidos.length > 0 ? pedidos[0].id : null,
  );
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState<boolean>(false);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");

  // Conteo dinámico por estado para los badges de las pestañas
  const conteos = useMemo(() => {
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
  }, [pedidos]);

  // Filtrado reactivo en memoria
  const pedidosFiltrados = useMemo(() => {
    if (filtroEstado === "todos") return pedidos;
    return pedidos.filter((p) => p.estado === filtroEstado);
  }, [pedidos, filtroEstado]);

  // Selección activa coherente
  const pedidoSeleccionado = useMemo(() => {
    if (!pedidoSeleccionadoId) return pedidosFiltrados[0] ?? null;
    const encontrado = pedidos.find((p) => p.id === pedidoSeleccionadoId);
    return encontrado ?? pedidosFiltrados[0] ?? null;
  }, [pedidos, pedidosFiltrados, pedidoSeleccionadoId]);

  const handleSeleccionarPedido = (id: string) => {
    setPedidoSeleccionadoId(id);
    setMostrarDetalleMovil(true);
  };

  const handleVolverListaMovil = () => {
    setMostrarDetalleMovil(false);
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
              : "bg-violet-100 text-violet-800 border border-violet-200/50 dark:bg-violet-950/60 dark:text-[#bb9af7] dark:border-violet-900/40"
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 overflow-x-auto py-1 scrollbar-none">
          <Tabs
            items={tabItems}
            activeKey={filtroEstado}
            onChange={setFiltroEstado}
            variant="segmented"
            size="md"
          />

          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono hidden sm:inline-block">
            Mostrando {pedidosFiltrados.length} de {pedidos.length} órdenes
          </span>
        </div>
      </div>

      {/* CASO: LISTA VACÍA POR BÚSQUEDA O SIN PEDIDOS */}
      {pedidos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-[#24283b] dark:bg-[#1a1b26]">
          {q ? (
            <>
              <div className="flex size-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 dark:bg-[#1f202c] dark:text-[#7aa2f7]">
                <SearchX className="size-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                No se encontraron pedidos
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                No hay órdenes que coincidan con el criterio &quot;{q}&quot;.
              </p>
              <Button href="/pedidos" variant="outline" size="sm" className="mt-5">
                Ver todos los pedidos
              </Button>
            </>
          ) : (
            <>
              <div className="flex size-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 dark:bg-[#1f202c] dark:text-[#7aa2f7]">
                <Package className="size-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                No hay pedidos registrados
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Comienza registrando la primera orden de trabajo.
              </p>
              <Button href="/pedidos/nuevo" variant="primary" size="sm" className="mt-5">
                <Plus className="size-4" />
                Nueva Orden
              </Button>
            </>
          )}
        </div>
      ) : pedidosFiltrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center dark:border-[#24283b] dark:bg-[#1a1b26]">
          <Filter className="size-8 text-zinc-400 mb-2" />
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Sin órdenes en estado &quot;{filtroEstado}&quot;
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Ningún pedido de la página actual coincide con este filtro operativo.
          </p>
          <button
            type="button"
            onClick={() => setFiltroEstado("todos")}
            className="mt-4 text-xs font-semibold text-blue-600 dark:text-[#7aa2f7] hover:underline"
          >
            Ver todas las órdenes
          </button>
        </div>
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

                const totalUsd = Number(pedido.total_usd) || 0;
                const saldoUsd = Math.max(
                  0,
                  Math.round((totalUsd - totalPagadoUsd) * 100) / 100,
                );

                const esPagado = saldoUsd === 0 && totalUsd > 0;
                const tieneAbonoParcial = totalPagadoUsd > 0 && saldoUsd > 0;
                const fecha = formatearFechaHoraCaracas(pedido.creado_en);
                const configEstado = ESTADO_CONFIG[pedido.estado as EstadoPedido];

                return (
                  <button
                    key={pedido.id}
                    type="button"
                    onClick={() => handleSeleccionarPedido(pedido.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all touch-manipulation min-h-[60px] active:scale-[0.98] ${
                      esSeleccionado
                        ? "border-blue-500 bg-blue-50/50 dark:border-[#7aa2f7] dark:bg-[#1f202c] shadow-xs"
                        : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654]"
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      {/* Fila 1: Número, Estado y Total */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-sm font-black text-zinc-900 dark:text-zinc-50">
                            #{pedido.numero_orden}
                          </span>
                          {configEstado && (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${configEstado.clasesBadge}`}
                            >
                              {configEstado.label}
                            </span>
                          )}
                          {pedido.anulado && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                              Anulada
                            </span>
                          )}
                        </div>

                        <span className="font-mono font-bold text-xs text-zinc-900 dark:text-zinc-100 shrink-0">
                          ${totalUsd.toFixed(2)}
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
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-[#e0af68]">
                              <AlertTriangle className="size-3" />
                              Resta ${saldoUsd.toFixed(2)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-[#f7768e]">
                              <DollarSign className="size-3" />
                              Resta ${saldoUsd.toFixed(2)}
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
                searchParams={{ q }}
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

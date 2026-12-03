"use client";

import {
  AlertCircle,
  ExternalLink,
  MessageCircle,
  Package,
  Plus,
  Receipt,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import {
  type ClasificacionRecurrencia,
  type MetricasCliente,
} from "@/lib/clientes/historial";
import { generarMensajeCobranza } from "@/lib/cobranzas/cuentas-por-cobrar";
import { formatearMonedaUSD } from "@/lib/moneda";
import { ESTADOS_METADATA, type EstadoPedido } from "@/lib/pedidos/estados";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import { Card, KpiCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Props = {
  clienteId: string;
  clienteNombre: string;
  clienteTelefono: string | null;
  metricas: MetricasCliente;
};

const BADGES_RECURRENCIA: Record<
  ClasificacionRecurrencia,
  { label: string; color: string }
> = {
  "Sin compras": {
    label: "Sin compras",
    color: "bg-zinc-100 text-zinc-600 dark:bg-[#1f202c] dark:text-zinc-400 dark:border dark:border-[#24283b]",
  },
  Nuevo: {
    label: "Nuevo cliente",
    color: "bg-blue-100 text-blue-800 dark:bg-[#7aa2f7]/15 dark:text-[#7aa2f7] dark:border dark:border-[#7aa2f7]/30",
  },
  Ocasional: {
    label: "Cliente ocasional",
    color: "bg-amber-100 text-amber-800 dark:bg-[#e0af68]/15 dark:text-[#e0af68] dark:border dark:border-[#e0af68]/30",
  },
  Recurrente: {
    label: "Cliente recurrente",
    color: "bg-blue-100 text-blue-800 dark:bg-[#7aa2f7]/15 dark:text-[#7aa2f7] dark:border dark:border-[#7aa2f7]/30",
  },
  "VIP / Frecuente": {
    label: "VIP / Frecuente",
    color: "bg-emerald-100 text-emerald-800 dark:bg-[#9ece6a]/15 dark:text-[#9ece6a] dark:border dark:border-[#9ece6a]/30",
  },
  "Inactivo (> 60 días)": {
    label: "Inactivo (> 60 días)",
    color: "bg-rose-100 text-rose-800 dark:bg-[#f7768e]/15 dark:text-[#f7768e] dark:border dark:border-[#f7768e]/30",
  },
};

function formatoFecha(iso: string): string {
  try {
    return formatearFechaHoraCaracas(iso, false);
  } catch {
    return "";
  }
}

export function HistorialClienteView({
  clienteId,
  clienteNombre,
  clienteTelefono,
  metricas,
}: Props) {
  const badgeClasificacion = BADGES_RECURRENCIA[metricas.clasificacion];

  return (
    <div className="space-y-6">
      {/* Tarjetas KPI de compras y recurrencia */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Comprado */}
        <KpiCard
          title="Total Comprado"
          value={formatearMonedaUSD(metricas.total_gastado_usd)}
          subtitle={`En ${metricas.total_pedidos_activos} pedido${metricas.total_pedidos_activos === 1 ? "" : "s"} activos`}
          icon={Wallet}
        />

        {/* Saldo Pendiente */}
        <KpiCard
          title="Saldo por Cobrar"
          value={formatearMonedaUSD(metricas.saldo_pendiente_usd)}
          subtitle={metricas.saldo_pendiente_usd > 0 ? "Saldo pendiente actual" : "100% al día"}
          icon={AlertCircle}
          variant={metricas.saldo_pendiente_usd > 0 ? "danger" : "default"}
        />

        {/* Ticket Promedio */}
        <KpiCard
          title="Ticket Promedio"
          value={formatearMonedaUSD(metricas.ticket_promedio_usd)}
          subtitle="Promedio por pedido"
          icon={TrendingUp}
        />

        {/* Recurrencia */}
        <Card className="flex flex-col justify-between p-4 sm:p-5 min-h-[115px]">
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <span>Recurrencia</span>
            <Sparkles className="size-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeClasificacion.color}`}
            >
              {badgeClasificacion.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {metricas.frecuencia_dias_promedio !== null
              ? `Compra cada ~${metricas.frecuencia_dias_promedio} días`
              : metricas.dias_desde_ultima_compra !== null
                ? `Última compra hace ${metricas.dias_desde_ultima_compra} días`
                : "Sin pedidos aún"}
          </p>
        </Card>
      </div>

      {/* Historial detallado de compras */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 sm:px-6 py-4 dark:border-[#24283b]">
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">
              Historial de Compras ({metricas.historial_pedidos.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Órdenes realizadas por el cliente ordenadas cronológicamente
            </p>
          </div>

          <Button
            href={`/pedidos/nuevo?cliente_id=${clienteId}`}
            variant="primary"
            size="sm"
            icon={Plus}
          >
            Nueva Orden
          </Button>
        </div>

        {metricas.historial_pedidos.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Package}
              title="Sin órdenes registradas"
              description="Este cliente aún no registra pedidos en el sistema."
              className="border-0 shadow-none p-6 sm:p-8"
            />
          </div>
        ) : (
          <>
            {/* Vista Móvil en Tarjetas (< md) */}
            <div className="divide-y divide-zinc-200 md:hidden dark:divide-[#24283b]">
              {metricas.historial_pedidos.map((pedido) => {
                const tieneSaldo = pedido.saldo_usd > 0 && !pedido.anulado;
                const debeCobrar = tieneSaldo && pedido.estado !== "entregado";
                const { enlaceWhatsApp } = debeCobrar
                  ? generarMensajeCobranza({
                      cliente_nombre: clienteNombre,
                      cliente_telefono: clienteTelefono,
                      numero_orden: pedido.numero_orden,
                      saldo_usd: pedido.saldo_usd,
                      saldo_bs: pedido.saldo_bs,
                      dias_antiguedad: 0,
                    })
                  : { enlaceWhatsApp: null };
                const metaEstado = ESTADOS_METADATA[pedido.estado as EstadoPedido];

                return (
                  <div key={pedido.pedido_id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/pedidos?q=${encodeURIComponent(pedido.numero_orden)}`}
                        className="inline-flex items-center gap-1 font-mono text-sm font-bold text-zinc-900 hover:underline dark:text-white"
                      >
                        {pedido.numero_orden}
                        <ExternalLink className="size-3 text-zinc-400" />
                      </Link>
                      {pedido.anulado ? (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:border dark:border-[#f7768e]/30 dark:bg-[#f7768e]/15 dark:text-[#f7768e]">
                          Anulado
                        </span>
                      ) : (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            metaEstado?.badgeColor ??
                            "bg-zinc-100 text-zinc-700 dark:border dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300"
                          }`}
                        >
                          {metaEstado?.label ?? pedido.estado.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <div>
                        <span className="block text-zinc-500 dark:text-zinc-400">Total</span>
                        <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                          {formatearMonedaUSD(pedido.total_usd)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-zinc-500 dark:text-zinc-400">Abonado</span>
                        <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatearMonedaUSD(pedido.total_pagado_usd)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-zinc-500 dark:text-zinc-400">Saldo</span>
                        <span className="font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                          {pedido.anulado
                            ? "-"
                            : tieneSaldo
                              ? formatearMonedaUSD(pedido.saldo_usd)
                              : "Pagado"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {formatoFecha(pedido.creado_en)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {enlaceWhatsApp && (
                          <a
                            href={enlaceWhatsApp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-[11px] font-bold text-emerald-900 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                          >
                            <MessageCircle className="size-3" />
                            Cobrar
                          </a>
                        )}
                        <Link
                          href={`/comanda/${pedido.pedido_id}?volver=/clientes`}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-700 shadow-sm dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300"
                        >
                          <Receipt className="size-3" />
                          Comanda
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tabla Escritorio (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-400">
                  <tr>
                    <th className="px-6 py-3.5">N° Orden</th>
                    <th className="px-6 py-3.5">Fecha</th>
                    <th className="px-6 py-3.5">Estado</th>
                    <th className="px-6 py-3.5 text-right">Total</th>
                    <th className="px-6 py-3.5 text-right">Abonado</th>
                    <th className="px-6 py-3.5 text-right">Saldo</th>
                    <th className="px-6 py-3.5 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-[#24283b]">
                  {metricas.historial_pedidos.map((pedido) => {
                    const tieneSaldo = pedido.saldo_usd > 0 && !pedido.anulado;
                    // En pedidos entregados NUNCA debe ofrecerse botón de cobro (un pedido entregado ya está saldado)
                    const debeCobrar = tieneSaldo && pedido.estado !== "entregado";
                    const { enlaceWhatsApp } = debeCobrar
                      ? generarMensajeCobranza({
                          cliente_nombre: clienteNombre,
                          cliente_telefono: clienteTelefono,
                          numero_orden: pedido.numero_orden,
                          saldo_usd: pedido.saldo_usd,
                          saldo_bs: pedido.saldo_bs,
                          dias_antiguedad: 0,
                        })
                      : { enlaceWhatsApp: null };
                    const metaEstado = ESTADOS_METADATA[pedido.estado as EstadoPedido];

                    return (
                      <tr
                        key={pedido.pedido_id}
                        className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-[#1f202c]/50"
                      >
                        <td className="px-6 py-4 font-bold text-zinc-900 dark:text-white">
                          <Link
                            href={`/pedidos?q=${encodeURIComponent(pedido.numero_orden)}`}
                            className="inline-flex items-center gap-1 font-mono hover:underline"
                          >
                            {pedido.numero_orden}
                            <ExternalLink className="size-3 text-zinc-400" />
                          </Link>
                        </td>

                        <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">
                          {formatoFecha(pedido.creado_en)}
                        </td>

                        <td className="px-6 py-4">
                          {pedido.anulado ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:border dark:border-[#f7768e]/30 dark:bg-[#f7768e]/15 dark:text-[#f7768e]">
                              Anulado
                            </span>
                          ) : (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                metaEstado?.badgeColor ??
                                "bg-zinc-100 text-zinc-700 dark:border dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300"
                              }`}
                            >
                              {metaEstado?.label ?? pedido.estado.replace(/_/g, " ")}
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right font-mono font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
                          {formatearMonedaUSD(pedido.total_usd)}
                        </td>

                        <td className="px-6 py-4 text-right font-mono font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatearMonedaUSD(pedido.total_pagado_usd)}
                        </td>

                        <td className="px-6 py-4 text-right font-mono font-bold tabular-nums">
                          {pedido.anulado ? (
                            <span className="text-zinc-400">-</span>
                          ) : tieneSaldo ? (
                            <span className="text-rose-600 dark:text-rose-400">
                              {formatearMonedaUSD(pedido.saldo_usd)}
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Pagado
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {enlaceWhatsApp && (
                              <a
                                href={enlaceWhatsApp}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-[11px] font-bold text-emerald-900 shadow-sm transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                                title="Recordar cobro de saldo por WhatsApp"
                              >
                                <MessageCircle className="size-3 text-emerald-600 dark:text-emerald-400" />
                                Cobrar
                              </a>
                            )}

                            <Link
                              href={`/comanda/${pedido.pedido_id}?volver=/clientes`}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300 dark:hover:bg-[#252b42]"
                            >
                              <Receipt className="size-3" />
                              Comanda
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

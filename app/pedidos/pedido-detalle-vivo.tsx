"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  Printer,
  User,
  MessageCircle,
  Package,
  Layers,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  FileText,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section";
import { EstadoControl } from "./estado-control";
import { BotonAvisoWhatsApp } from "./boton-aviso-whatsapp";
import { AuditoriaModal } from "./auditoria-modal";
import { AnularPedidoModal } from "./anular-pedido-modal";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import { type EstadoPedido } from "@/lib/pedidos/estados";

export type PedidoItemDetalle = {
  id: string;
  cantidad: number;
  precio_usd: number;
  descripcion: string | null;
  dimensiones: string | null;
  acabados: string | null;
  servicios?: {
    id?: string;
    nombre: string;
  } | null;
};

export type PedidoDirectorioItem = {
  id: string;
  numero_orden: number;
  estado: string;
  total_usd: number | string;
  creado_en: string;
  anulado: boolean | null;
  motivo_anulacion: string | null;
  cliente_id?: string;
  clientes:
    | {
        nombre: string;
        telefono: string | null;
      }
    | Array<{
        nombre: string;
        telefono: string | null;
      }>
    | null;
  pagos?: Array<{
    monto: number | string;
    moneda: string;
  }> | null;
  tasas_cambio?: {
    valor_bs_por_usd?: number | string;
  } | null;
  pedido_items?: PedidoItemDetalle[] | null;
};

type Props = {
  pedido: PedidoDirectorioItem | null;
  rolUsuario: string;
  onVolverMovil?: () => void;
};

/**
 * Normaliza el enlace a WhatsApp con mensaje inicial
 */
function normalizarEnlaceWhatsApp(telefono: string, nombre: string, orden: number): string {
  const soloDigitos = telefono.replace(/\D/g, "");
  const numCompleto = soloDigitos.startsWith("58")
    ? soloDigitos
    : `58${soloDigitos.replace(/^0/, "")}`;
  const mensaje = encodeURIComponent(
    `Hola ${nombre}, te saludamos de APSys respecto a tu orden #ORD-${orden}.`,
  );
  return `https://wa.me/${numCompleto}?text=${mensaje}`;
}

export function PedidoDetalleVivo({ pedido, rolUsuario, onVolverMovil }: Props) {
  if (!pedido) {
    return (
      <Card className="flex flex-col items-center justify-center p-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-[#1f202c] dark:text-[#7aa2f7]">
          <Package className="size-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Ninguna orden seleccionada
        </h3>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Selecciona una orden del listado para inspeccionar su ficha viva, renglones técnicos y acciones de taller.
        </p>
      </Card>
    );
  }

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
  const saldoUsd = Math.max(0, Math.round((totalUsd - totalPagadoUsd) * 100) / 100);
  const totalBs = Math.round(totalUsd * tasaValor * 100) / 100;
  const saldoBs = Math.round(saldoUsd * tasaValor * 100) / 100;

  const esPagado = saldoUsd === 0 && totalUsd > 0;
  const tieneAbonoParcial = totalPagadoUsd > 0 && saldoUsd > 0;
  const fecha = formatearFechaHoraCaracas(pedido.creado_en);
  const items = pedido.pedido_items ?? [];

  return (
    <Card className="p-6 space-y-6">
      {/* Botón de Retorno para Móvil */}
      {onVolverMovil && (
        <div className="lg:hidden pb-3 border-b border-zinc-100 dark:border-[#24283b]">
          <button
            type="button"
            onClick={onVolverMovil}
            className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-[#7aa2f7] hover:underline touch-manipulation min-h-[44px] active:scale-[0.98]"
          >
            <ArrowLeft className="size-4" />
            <span>← Volver a lista de órdenes</span>
          </button>
        </div>
      )}

      {/* Cabecera de la Orden */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#24283b]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight">
              #ORD-{pedido.numero_orden}
            </span>
            <EstadoControl
              pedidoId={pedido.id}
              estadoActual={pedido.estado as EstadoPedido}
              rolUsuario={rolUsuario}
              anulado={pedido.anulado ?? false}
              modo="solo_badge"
            />
          </div>
          <p className="flex items-center gap-1.5 mt-1 text-xs text-zinc-400 dark:text-zinc-500">
            <Clock className="size-3.5" />
            <span>Ingresado: {fecha}</span>
          </p>
        </div>

        {/* Enlace rápido a Comanda */}
        <Link
          href={`/comanda/${pedido.id}`}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-zinc-300 dark:hover:bg-[#252b42] dark:hover:text-[#f8fafc] touch-manipulation active:scale-[0.98]"
        >
          <Printer className="size-4 text-zinc-500 dark:text-zinc-400" />
          <span>Comanda Técnica</span>
        </Link>
      </div>

      {/* Aviso de Anulación si aplica */}
      {pedido.anulado && pedido.motivo_anulacion && (
        <div className="rounded-xl border border-rose-200/80 bg-rose-50/80 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <p className="font-semibold">Esta orden de trabajo ha sido anulada:</p>
          <p className="mt-0.5">{pedido.motivo_anulacion}</p>
        </div>
      )}

      {/* Identidad del Cliente */}
      <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-[#24283b] dark:bg-[#16161e]/60">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-[#1f202c] dark:text-[#7aa2f7] border border-blue-200/50 dark:border-[#2f3654]">
              <User className="size-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Cliente Asociado
              </span>
              <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                {clienteData?.nombre ?? "Cliente no especificado"}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate">
                {clienteData?.telefono || "Sin teléfono registrado"}
              </p>
            </div>
          </div>

          {clienteData?.telefono && (
            <a
              href={normalizarEnlaceWhatsApp(
                clienteData.telefono,
                clienteData.nombre,
                pedido.numero_orden,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 self-start sm:self-center text-xs font-semibold text-emerald-600 dark:text-[#9ece6a] hover:underline"
            >
              <MessageCircle className="size-4" />
              <span>Contactar WhatsApp</span>
            </a>
          )}
        </div>
      </div>

      {/* Mini-KPIs Financieros (Grid 3 columnas) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-zinc-100 bg-white p-3.5 shadow-2xs dark:border-[#24283b] dark:bg-[#1a1b26]">
          <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Total Orden
          </span>
          <p className="mt-0.5 font-mono text-base font-bold text-zinc-900 dark:text-zinc-50">
            ${totalUsd.toFixed(2)} USD
          </p>
          <p className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
            Bs. {totalBs.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-100 bg-white p-3.5 shadow-2xs dark:border-[#24283b] dark:bg-[#1a1b26]">
          <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Total Abonado
          </span>
          <p className="mt-0.5 font-mono text-base font-bold text-blue-600 dark:text-[#7aa2f7]">
            ${totalPagadoUsd.toFixed(2)} USD
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
            {listaPagos.length} {listaPagos.length === 1 ? "abono" : "abonos"} registrados
          </p>
        </div>

        <div className="rounded-xl border border-zinc-100 bg-white p-3.5 shadow-2xs dark:border-[#24283b] dark:bg-[#1a1b26]">
          <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Saldo Pendiente
          </span>
          <p
            className={`mt-0.5 font-mono text-base font-bold ${
              esPagado
                ? "text-emerald-600 dark:text-[#9ece6a]"
                : "text-amber-600 dark:text-[#e0af68]"
            }`}
          >
            ${saldoUsd.toFixed(2)} USD
          </p>
          <div className="mt-1">
            {esPagado ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-[#9ece6a]">
                <CheckCircle2 className="size-3 text-emerald-600 dark:text-[#9ece6a]" />
                100% Pagado
              </span>
            ) : tieneAbonoParcial ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-[#e0af68]">
                <AlertTriangle className="size-3 text-amber-600 dark:text-[#e0af68]" />
                Resta Bs. {saldoBs.toFixed(2)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-[#f7768e]">
                <DollarSign className="size-3 text-rose-600 dark:text-[#f7768e]" />
                Sin abono
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Renglones / Especificaciones Técnicas */}
      <div className="space-y-3">
        <SectionHeader
          title={`Especificaciones Técnicas (${items.length})`}
          subtitle="Servicios, dimensiones calculadas y acabados de producción"
        />

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-500 dark:border-[#24283b] dark:text-zinc-400">
            <Layers className="size-5 mx-auto mb-1 text-zinc-400" />
            No hay desglose de renglones registrado para esta orden.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[280px] overflow-y-auto scrollbar-none pr-1">
            {items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3 text-xs dark:border-[#24283b] dark:bg-[#16161e]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-blue-500/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-blue-700 dark:text-[#7aa2f7]">
                        {item.cantidad}x
                      </span>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {item.servicios?.nombre ?? "Servicio personalizado"}
                      </p>
                    </div>

                    {item.dimensiones && (
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-mono">
                        <span className="font-semibold text-zinc-500">Medidas:</span>{" "}
                        {item.dimensiones}
                      </p>
                    )}

                    {item.acabados && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="font-semibold text-zinc-500">Acabados:</span>{" "}
                        {item.acabados}
                      </p>
                    )}

                    {item.descripcion && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 italic">
                        {item.descripcion}
                      </p>
                    )}
                  </div>

                  <span className="font-mono font-bold text-xs text-zinc-900 dark:text-zinc-100 shrink-0">
                    ${(Number(item.precio_usd) || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Botonera Operativa Integrada */}
      <div className="pt-4 border-t border-zinc-100 dark:border-[#24283b] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Botón de avance operativo de estado */}
          <EstadoControl
            pedidoId={pedido.id}
            estadoActual={pedido.estado as EstadoPedido}
            rolUsuario={rolUsuario}
            anulado={pedido.anulado ?? false}
            modo="solo_boton"
          />

          {/* Notificación de WhatsApp al estar listo */}
          {pedido.estado === "listo" && !pedido.anulado && (
            <BotonAvisoWhatsApp
              telefono={clienteData?.telefono}
              nombreCliente={clienteData?.nombre ?? "Cliente"}
              numeroOrden={pedido.numero_orden}
              totalUsd={totalUsd}
              saldoUsd={saldoUsd}
              tasaBsPorUsd={tasaValor}
            />
          )}
        </div>

        {/* Auditoría y Anulación (rol gerencial) */}
        {rolUsuario === "gerencial" && (
          <div className="flex items-center gap-2">
            <AuditoriaModal
              pedidoId={pedido.id}
              numeroOrden={pedido.numero_orden}
            />

            {!pedido.anulado && (
              <AnularPedidoModal
                pedidoId={pedido.id}
                numeroOrden={pedido.numero_orden}
              />
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

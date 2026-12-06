"use client";

import React from "react";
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
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section";
import { EstadoControl } from "./estado-control";
import { BotonAvisoWhatsApp } from "./boton-aviso-whatsapp";
import { AuditoriaModal } from "./auditoria-modal";
import { AnularPedidoModal } from "./anular-pedido-modal";
import { RegistrarAbonoModal } from "./registrar-abono-modal";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import {
  formatearMonedaBs,
  formatearMonedaUSD,
  redondearMonedaHalfUp,
} from "@/lib/moneda";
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
      <EmptyState
        icon={Package}
        title="Ninguna orden seleccionada"
        description="Selecciona una orden del listado para inspeccionar su ficha viva, renglones técnicos y acciones de taller."
      />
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

  const totalUsd = redondearMonedaHalfUp(Number(pedido.total_usd) || 0);
  const saldoUsd = Math.max(0, redondearMonedaHalfUp(totalUsd - totalPagadoUsd));
  const totalBs = redondearMonedaHalfUp(totalUsd * tasaValor);
  const saldoBs = redondearMonedaHalfUp(saldoUsd * tasaValor);

  const esPagado = saldoUsd === 0 && totalUsd > 0;
  const tieneAbonoParcial = totalPagadoUsd > 0 && saldoUsd > 0;
  const fecha = formatearFechaHoraCaracas(pedido.creado_en);
  const items = pedido.pedido_items ?? [];

  return (
    <Card className="p-6 space-y-6">
      {/* Botón de Retorno para Móvil (una sola flecha visual, preservando nombre accesible) */}
      {onVolverMovil && (
        <div className="lg:hidden pb-3 border-b border-zinc-100 dark:border-[#24283b]">
          <button
            type="button"
            aria-label="← Volver a lista de órdenes"
            onClick={onVolverMovil}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#3b5998] dark:text-[#7aa2f7] hover:underline touch-manipulation min-h-[44px] active:scale-[0.98]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Volver a lista de órdenes</span>
          </button>
        </div>
      )}

      {/* Cabecera de la Orden */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#24283b]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight tabular-nums">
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

        {/* Enlace rápido a Comanda con retorno contextual */}
        <Button
          href={`/comanda/${pedido.id}?volver=/pedidos`}
          variant="outline"
          size="md"
          icon={Printer}
        >
          Comanda Técnica
        </Button>
      </div>

      {/* Aviso de Anulación si aplica */}
      {pedido.anulado && pedido.motivo_anulacion && (
        <Alert variant="danger" title="Esta orden de trabajo ha sido anulada:">
          {pedido.motivo_anulacion}
        </Alert>
      )}

      {/* Identidad del Cliente (superficie plana con divisor inferior) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-[#24283b]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-[#1f202c] dark:text-[#7aa2f7] border border-zinc-200 dark:border-[#2f3654]">
            <User className="size-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Cliente Asociado
            </span>
            <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
              {clienteData?.nombre ?? "Cliente no especificado"}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate tabular-nums">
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

      {/* Tira Métrica Financiera Plana (cero cajas anidadas) */}
      <KpiStrip
        columns={3}
        items={[
          {
            title: "Total Orden",
            value: `${formatearMonedaUSD(totalUsd)} USD`,
            subtitle: (
              <span className="font-mono tabular-nums">
                {formatearMonedaBs(totalBs)}
              </span>
            ),
          },
          {
            variant: "info",
            title: "Total Abonado",
            value: `${formatearMonedaUSD(totalPagadoUsd)} USD`,
            subtitle: `${listaPagos.length} ${listaPagos.length === 1 ? "abono" : "abonos"} registrados`,
          },
          {
            variant: esPagado
              ? "success"
              : tieneAbonoParcial
                ? "warning"
                : "danger",
            title: "Saldo Pendiente",
            value: `${formatearMonedaUSD(saldoUsd)} USD`,
            subtitle: esPagado ? (
              <Badge variant="success" size="sm" icon={CheckCircle2}>
                100% Pagado
              </Badge>
            ) : tieneAbonoParcial ? (
              <Badge variant="warning" size="sm" icon={AlertTriangle}>
                Resta {formatearMonedaBs(saldoBs)}
              </Badge>
            ) : (
              <Badge variant="danger" size="sm" icon={DollarSign}>
                Sin abono
              </Badge>
            ),
          },
        ]}
      />

      {/* Renglones / Especificaciones Técnicas */}
      <div className="space-y-3">
        <SectionHeader
          title={`Especificaciones Técnicas (${items.length})`}
          subtitle="Servicios, dimensiones calculadas y acabados de producción"
        />

        {items.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="Sin renglones registrados"
            description="No hay desglose de renglones registrado para esta orden."
            className="py-8"
          />
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-[#24283b] border-y border-zinc-100 dark:border-[#24283b] max-h-[280px] overflow-y-auto scrollbar-none pr-1">
            {items.map((item, idx) => (
              <div key={item.id || idx} className="py-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-zinc-800 dark:bg-[#1f202c] dark:text-[#7aa2f7]">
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

                  <span className="font-mono font-bold tabular-nums text-xs text-zinc-900 dark:text-zinc-100 shrink-0">
                    {formatearMonedaUSD(Number(item.precio_usd) || 0)}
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

          {/* Acción directa de registro de abono en ficha viva */}
          {saldoUsd > 0 && !pedido.anulado && pedido.estado !== "cancelado" && (
            <RegistrarAbonoModal
              pedidoId={pedido.id}
              numeroOrden={pedido.numero_orden}
              saldoUsd={saldoUsd}
              tasaBsPorUsd={tasaValor}
            />
          )}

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

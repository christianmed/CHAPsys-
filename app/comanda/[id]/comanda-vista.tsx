"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Printer,
  Receipt,
  User,
} from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatearFechaHoraCaracas } from "@/lib/fechas";

export type FormatoImpresion = "a4" | "ticket";

type Props = {
  pedido: {
    id: string;
    numero_orden: number;
    estado: string;
    total_usd: number;
    creado_en: string;
    notas: string | null;
    cliente: {
      nombre: string;
      telefono: string | null;
    } | null;
    items: Array<{
      id: string;
      servicio_nombre: string;
      descripcion: string | null;
      dimensiones: string | null;
      acabados: string | null;
      cantidad: number;
      precio_usd: number;
    }>;
    pagos: Array<{
      monto: number;
      moneda: string;
      referencia: string | null;
    }>;
    tasa_bs: number;
  };
  barcodeSvg: string;
  qrSvg: string;
  volver?: string;
};

const RUTAS_RETORNO: Record<string, { label: string; href: string }> = {
  "/clientes": { label: "Volver a Clientes", href: "/clientes" },
  "/taller": { label: "Volver al Taller", href: "/taller" },
  "/": { label: "Volver a Inicio", href: "/" },
  "/pedidos": { label: "Volver a Pedidos", href: "/pedidos" },
  "/dashboard": { label: "Volver al Dashboard", href: "/dashboard" },
  "/recordatorios": { label: "Volver a Recordatorios", href: "/recordatorios" },
  "/cuentas-por-cobrar": {
    label: "Volver a Cuentas por Cobrar",
    href: "/cuentas-por-cobrar",
  },
};

function resolverDestinoRetorno(volver?: string): {
  label: string;
  href: string;
} {
  if (!volver || !volver.startsWith("/") || volver.startsWith("//")) {
    return { label: "Volver a Pedidos", href: "/pedidos" };
  }
  if (RUTAS_RETORNO[volver]) {
    return RUTAS_RETORNO[volver];
  }
  const rutaBase = volver.split("?")[0];
  if (RUTAS_RETORNO[rutaBase]) {
    return { label: RUTAS_RETORNO[rutaBase].label, href: volver };
  }
  return { label: "Volver a Pedidos", href: "/pedidos" };
}

/**
 * Vista interactiva e imprimible de la comanda de producción.
 * Integra diseño de mesa de trabajo digital con conmutador canónico de formatos (A4 vs Ticket 80mm),
 * elevación de papel y estilos dinámicos `@media print` para impresoras láser o térmicas.
 */
export function ComandaVista({ pedido, barcodeSvg, qrSvg, volver }: Props) {
  const [formato, setFormato] = useState<FormatoImpresion>("a4");

  const destinoRetorno = resolverDestinoRetorno(volver);

  const fechaFormateada = formatearFechaHoraCaracas(pedido.creado_en);

  const totalPagadoUsd = pedido.pagos.reduce((acc, p) => {
    if (p.moneda === "USD") return acc + Number(p.monto);
    return acc + Number(p.monto) / (pedido.tasa_bs || 1);
  }, 0);

  const saldoUsd = Math.max(
    0,
    Math.round((pedido.total_usd - totalPagadoUsd) * 100) / 100,
  );
  const saldoBs = Math.round(saldoUsd * pedido.tasa_bs * 100) / 100;
  const esPagado = saldoUsd === 0 && pedido.total_usd > 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-dvh bg-zinc-100/80 py-6 text-zinc-900 print:bg-white print:p-0 dark:bg-[#16161e] dark:text-zinc-100 print:dark:bg-white print:dark:text-black">
      {/* =========================================================================
          BARRA DE HERRAMIENTAS CANÓNICA (NO SE IMPRIME)
          ========================================================================= */}
      <aside
        aria-label="Controles de comanda"
        className="no-print mx-auto mb-6 flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-4"
      >
        {/* Retorno contextual canónico */}
        <Button
          href={destinoRetorno.href}
          variant="outline"
          size="sm"
          icon={ArrowLeft}
        >
          {destinoRetorno.label}
        </Button>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Indicador de Tasa Oficial fijada en el pedido */}
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-[#24283b] bg-white dark:bg-[#1a1b26] text-[11px] font-mono text-zinc-600 dark:text-zinc-300 shadow-xs">
            <span className="text-zinc-400">Tasa:</span>
            <span className="font-bold font-mono">
              {Number(pedido.tasa_bs || 0).toFixed(2)} Bs/$
            </span>
          </span>

          {/* Selector Segmentado Canónico (Tabs) */}
          <Tabs
            variant="segmented"
            size="md"
            activeKey={formato}
            onChange={(key) => setFormato(key as FormatoImpresion)}
            items={[
              {
                key: "a4",
                label: "Hoja A4",
                icon: FileText,
              },
              {
                key: "ticket",
                label: "Ticket 80mm",
                icon: Receipt,
              },
            ]}
          />

          {/* Botón de Impresión Canónico */}
          <Button
            type="button"
            variant="primary"
            size="md"
            icon={Printer}
            onClick={handlePrint}
          >
            Imprimir Comanda
          </Button>
        </div>
      </aside>

      {/* =========================================================================
          PREVISUALIZACIÓN DE MESA DE TRABAJO (DOCUMENTO IMPRIMIBLE)
          ========================================================================= */}
      <div className="flex justify-center px-4 print:p-0">
        <div
          className={`bg-white text-zinc-900 transition-all duration-300 ease-in-out print:shadow-none print:border-none print:m-0 print:p-0 ${
            formato === "ticket"
              ? "w-full max-w-[340px] rounded-lg border border-zinc-200 shadow-xl shadow-black/10 dark:shadow-black/50 p-5 font-mono text-xs"
              : "w-full max-w-3xl rounded-2xl border border-zinc-200/90 shadow-2xl shadow-black/10 dark:shadow-black/50 p-7 sm:p-9"
          }`}
        >
          {/* ==================== FORMATO HOJA A4 ==================== */}
          {formato === "a4" ? (
            <div className="space-y-6">
              {/* CABECERA FORMAL CON IDENTIDAD Y TRAZABILIDAD */}
              <header className="border-b-2 border-zinc-900 pb-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-zinc-950">
                      Sol_gráficas C.J., C.A.
                    </h1>
                    <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 mt-0.5">
                      Comanda Técnica de Producción y Recepción
                    </p>
                    <div className="mt-3 flex items-center gap-3 text-xs text-zinc-600">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Clock className="size-3.5 text-zinc-400" />
                        {fechaFormateada}
                      </span>
                    </div>
                  </div>

                  {/* Número de orden con estado */}
                  <div className="text-left sm:text-right shrink-0">
                    <span className="block text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                      Número de Orden
                    </span>
                    <span className="text-3xl font-black font-mono tracking-tight text-zinc-950">
                      #{pedido.numero_orden}
                    </span>
                    <div className="mt-1 flex sm:justify-end">
                      <Badge
                        variant={
                          pedido.estado === "listo"
                            ? "success"
                            : pedido.estado === "en_produccion"
                              ? "warning"
                              : "neutral"
                        }
                        size="sm"
                      >
                        {pedido.estado.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* BLOQUE DUAL DE CÓDIGOS DE LECTURA (BARRAS + QR) */}
                <div className="mt-5 pt-4 border-t border-dashed border-zinc-300 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-zinc-50/70 p-3.5 rounded-xl print:bg-white print:border-zinc-400">
                  {/* Código de barras para lector láser USB */}
                  <div className="flex flex-col items-center sm:items-start">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      Código de Barras (Escáner Láser Mostrador / Corte)
                    </span>
                    <div
                      className="w-48 text-zinc-900 print:text-black [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
                      dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                    />
                    <span className="font-mono text-[11px] font-bold tracking-widest mt-0.5 text-zinc-700">
                      *ORD-{pedido.numero_orden}*
                    </span>
                  </div>

                  {/* Código QR para escáner móvil de operario */}
                  <div className="flex items-center justify-center sm:justify-end gap-3.5 border-t sm:border-t-0 sm:border-l border-zinc-200 sm:pl-4 pt-3 sm:pt-0 print:border-zinc-300">
                    <div
                      className="size-20 shrink-0 text-zinc-900 print:text-black overflow-hidden [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
                      dangerouslySetInnerHTML={{ __html: qrSvg }}
                    />
                    <div className="text-left min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                        Escáner Móvil Taller
                      </span>
                      <p className="text-[10px] text-zinc-500 leading-snug mt-0.5 max-w-[140px]">
                        Escanea con la cámara para actualizar estado de producción.
                      </p>
                    </div>
                  </div>
                </div>
              </header>

              {/* DATOS DEL CLIENTE */}
              <section className="bg-zinc-50/60 p-4 rounded-xl border border-zinc-200 print:bg-white print:border-zinc-300">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Cliente / Razón Social
                    </span>
                    <span className="text-sm font-bold text-zinc-900 flex items-center gap-1.5 mt-0.5">
                      <User className="size-3.5 text-zinc-500" />
                      {pedido.cliente?.nombre ?? "Cliente no especificado"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Teléfono de Contacto
                    </span>
                    <span className="text-sm font-mono font-semibold text-zinc-800 mt-0.5 block">
                      {pedido.cliente?.telefono ?? "Sin teléfono registrado"}
                    </span>
                  </div>
                </div>
              </section>

              {/* MATRIZ DE TRABAJOS A PRODUCIR (ALTO IMPACTO VISUAL) */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-black uppercase tracking-wider text-zinc-800">
                    Detalle de Trabajos y Especificaciones ({pedido.items.length}{" "}
                    {pedido.items.length === 1 ? "ítem" : "ítems"})
                  </h2>
                  <span className="text-[11px] text-zinc-400 font-medium">
                    Verificar medidas y acabados antes de imprimir
                  </span>
                </div>

                <div className="rounded-xl border border-zinc-200 overflow-hidden print:border-black">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-100/80 border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-700 print:bg-zinc-200 print:border-black">
                      <tr>
                        <th className="py-2.5 px-3 w-8 text-center">#</th>
                        <th className="py-2.5 px-3">Servicio / Descripción</th>
                        <th className="py-2.5 px-3">Medidas (Ancho x Alto)</th>
                        <th className="py-2.5 px-3">Acabados</th>
                        <th className="py-2.5 px-3 text-center">Cant.</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 print:divide-black">
                      {pedido.items.map((item, idx) => (
                        <tr
                          key={item.id}
                          className="hover:bg-zinc-50/50 transition-colors"
                        >
                          <td className="py-3 px-3 text-center font-bold text-zinc-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-zinc-950 block text-xs sm:text-sm">
                              {item.servicio_nombre}
                            </span>
                            {item.descripcion && (
                              <p className="text-[11px] text-zinc-500 italic mt-0.5">
                                {item.descripcion}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-zinc-900">
                            {item.dimensiones ? (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 print:border-black font-mono text-xs">
                                {item.dimensiones}
                              </span>
                            ) : (
                              <span className="text-zinc-400 italic">Estándar</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-zinc-700">
                            {item.acabados ? (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 print:border-black text-[11px] font-medium">
                                {item.acabados}
                              </span>
                            ) : (
                              <span className="text-zinc-400 italic">Sin acabados</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-black text-sm">
                            x{item.cantidad}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-zinc-900">
                            ${(Number(item.precio_usd || 0) * item.cantidad).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* OBSERVACIONES Y NOTAS OPERATIVAS */}
              {pedido.notas && (
                <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs text-amber-950 print:border-zinc-400 print:bg-white print:text-black">
                  <span className="block font-bold uppercase tracking-wider text-[11px] text-amber-900 print:text-black mb-0.5">
                    Observaciones Operativas / Instrucciones de Taller:
                  </span>
                  <p className="text-zinc-800 leading-relaxed print:text-black">
                    {pedido.notas}
                  </p>
                </section>
              )}

              {/* RESUMEN FINANCIERO Y CONTROL DE SALDO */}
              <section className="pt-4 border-t-2 border-zinc-900 print:border-black">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
                  {/* Historial de pagos abonados */}
                  <div className="text-xs space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                      Registro de Cobranzas y Abonos
                    </span>
                    {pedido.pagos && pedido.pagos.length > 0 ? (
                      pedido.pagos.map((pago, pIdx) => (
                        <div
                          key={pIdx}
                          className="flex items-center justify-between text-zinc-600 border-b border-dashed border-zinc-200 pb-1"
                        >
                          <span>
                            Abono #{pIdx + 1} ({pago.moneda}){" "}
                            {pago.referencia ? `• Ref: ${pago.referencia}` : ""}
                          </span>
                          <span className="font-mono font-semibold">
                            ${Number(pago.monto).toFixed(2)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-zinc-400 italic">
                        Sin pagos registrados al momento de la orden.
                      </p>
                    )}
                  </div>

                  {/* Resumen total y caja de saldo */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-zinc-600">
                      <span>Total Facturado:</span>
                      <span className="font-mono font-bold text-zinc-900">
                        ${pedido.total_usd.toFixed(2)} USD
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-zinc-600">
                      <span>Total Abonado:</span>
                      <span className="font-mono font-bold text-emerald-700 print:text-black">
                        ${totalPagadoUsd.toFixed(2)} USD
                      </span>
                    </div>

                    <div className="pt-2 border-t border-zinc-300 print:border-black">
                      {esPagado ? (
                        <div className="p-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-900 text-center font-bold text-xs uppercase tracking-wide print:border-black print:bg-white print:text-black">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="size-4 text-emerald-600 print:text-black" />
                            TOTALMENTE CANCELADO — MATERIAL AUTORIZADO PARA ENTREGA
                          </span>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl border-2 border-zinc-900 bg-zinc-900 text-white flex items-center justify-between print:border-black print:bg-white print:text-black">
                          <div>
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-300 print:text-black">
                              Saldo Pendiente al Retiro
                            </span>
                            <span className="text-lg font-black font-mono">
                              ${saldoUsd.toFixed(2)} USD
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-mono font-bold text-zinc-200 print:text-black block">
                              ~ {saldoBs.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs.
                            </span>
                            <span className="text-[10px] text-zinc-400 print:text-black">
                              Tasa BCV: {pedido.tasa_bs.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : (
            /* ==================== FORMATO TICKET TÉRMICO 80MM ==================== */
            <div className="space-y-4">
              {/* CABECERA TICKET */}
              <div className="text-center pb-3 border-b-2 border-dashed border-zinc-400">
                <h2 className="text-base font-black uppercase tracking-tight">
                  Sol_gráficas C.J., C.A.
                </h2>
                <p className="text-[10px] text-zinc-600 uppercase">
                  Comanda Técnica de Taller
                </p>
                <div className="mt-2 text-xl font-black font-mono">
                  ORDEN #{pedido.numero_orden}
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  {fechaFormateada}
                </div>
              </div>

              {/* CÓDIGO DE BARRAS TICKET */}
              <div className="flex flex-col items-center justify-center py-1">
                <div
                  className="w-44 text-zinc-900 print:text-black [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                />
                <span className="font-mono text-[10px] tracking-widest mt-0.5">
                  *ORD-{pedido.numero_orden}*
                </span>
              </div>

              {/* CLIENTE TICKET */}
              <div className="border-y border-dashed border-zinc-300 py-2 text-left">
                <div className="font-bold truncate">
                  Cliente: {pedido.cliente?.nombre ?? "No especificado"}
                </div>
                {pedido.cliente?.telefono && (
                  <div className="text-zinc-600 text-[11px] mt-0.5">
                    Tel: {pedido.cliente.telefono}
                  </div>
                )}
              </div>

              {/* ÍTEMS TICKET */}
              <div className="space-y-2 text-left">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 border-b border-zinc-300 pb-1">
                  Ítems de Producción ({pedido.items.length})
                </div>

                <div className="divide-y divide-zinc-200">
                  {pedido.items.map((item, idx) => (
                    <div key={item.id} className="py-2">
                      <div className="flex justify-between font-bold">
                        <span>
                          #{idx + 1} {item.servicio_nombre}
                        </span>
                        <span>x{item.cantidad}</span>
                      </div>
                      {item.dimensiones && (
                        <div className="text-[11px] text-zinc-700">
                          Medidas: {item.dimensiones}
                        </div>
                      )}
                      {item.acabados && (
                        <div className="text-[11px] text-zinc-700">
                          Acabados: {item.acabados}
                        </div>
                      )}
                      {item.descripcion && (
                        <div className="text-[10px] text-zinc-500 italic">
                          Detalle: {item.descripcion}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* NOTAS TICKET */}
              {pedido.notas && (
                <div className="border border-dashed border-zinc-400 p-2 text-left text-[11px] rounded">
                  <span className="font-bold block uppercase text-[10px]">
                    Notas:
                  </span>
                  <span>{pedido.notas}</span>
                </div>
              )}

              {/* TOTAL Y SALDO TICKET */}
              <div className="border-t-2 border-dashed border-zinc-400 pt-2 space-y-1 text-left">
                <div className="flex justify-between">
                  <span>Total Orden:</span>
                  <span className="font-bold">${pedido.total_usd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Abonado:</span>
                  <span className="font-semibold text-emerald-800">
                    ${totalPagadoUsd.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-black text-sm pt-1 border-t border-zinc-300">
                  <span>Saldo a Cobrar:</span>
                  <span>${saldoUsd.toFixed(2)} USD</span>
                </div>
                <div className="text-right text-[11px] text-zinc-600">
                  (~ {saldoBs.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs.)
                </div>

                {esPagado && (
                  <div className="text-center font-bold text-xs uppercase tracking-wider text-emerald-800 pt-1">
                    *** PAGADO EN TOTALIDAD ***
                  </div>
                )}
              </div>

              {/* QR CODE TICKET */}
              <div className="pt-3 border-t border-dashed border-zinc-400 flex flex-col items-center text-center">
                <div
                  className="size-24 shrink-0 text-zinc-900 print:text-black overflow-hidden [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-600 mt-2 block">
                  Escanear en taller con móvil
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          ESTILOS CSS @media print NATIVOS PARA IMPRESORAS Y TICKETERAS
          ========================================================================= */}
      <style jsx global>{`
        @media print {
          @page {
            margin: ${formato === "a4" ? "8mm" : "2mm"};
            size: ${formato === "a4" ? "A4 portrait" : "80mm auto"};
          }
          body {
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          /* Asegurar contraste monocromático absoluto en papel */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}

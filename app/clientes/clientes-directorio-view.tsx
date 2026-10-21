"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  LayoutGrid,
  MessageCircle,
  Plus,
  Receipt,
  SplitSquareVertical,
  Table2,
  User,
} from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ClientesBuscador } from "./clientes-buscador";

export type ClientePedidoResumen = {
  id: string;
  numero_orden?: number;
  total_usd: number | string;
  anulado: boolean | null;
  estado?: string;
  creado_en?: string;
};

export type ClienteItem = {
  id: string;
  nombre: string;
  telefono: string | null;
  notas: string | null;
  creado_en: string;
  pedidos: ClientePedidoResumen[];
};

type Props = {
  clientes: ClienteItem[];
  q: string;
};

export type VistaDirectorio = "tabla" | "cuadricula" | "dividida";

/**
 * Obtener iniciales de un cliente (ej. "Juan Pérez" -> "JP")
 */
function obtenerIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "CL";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

/**
 * Normalizar teléfono para enlace de WhatsApp
 */
function normalizarEnlaceWhatsApp(telefono: string, nombre: string): string {
  const soloDigitos = telefono.replace(/\D/g, "");
  const numCompleto = soloDigitos.startsWith("58")
    ? soloDigitos
    : `58${soloDigitos.replace(/^0/, "")}`;
  const mensaje = encodeURIComponent(`Hola ${nombre}, te saludamos de APSys Taller Gráfico.`);
  return `https://wa.me/${numCompleto}?text=${mensaje}`;
}

export function ClientesDirectorioView({ clientes, q }: Props) {
  const [vista, setVista] = useState<VistaDirectorio>(() => {
    if (typeof window !== "undefined") {
      try {
        const guardada = localStorage.getItem("apsys-clientes-vista") as VistaDirectorio | null;
        if (guardada === "tabla" || guardada === "cuadricula" || guardada === "dividida") {
          return guardada;
        }
      } catch {
        // Ignorar
      }
    }
    return "tabla";
  });
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState<string | null>(
    clientes.length > 0 ? clientes[0].id : null,
  );

  const cambiarVista = (nuevaVista: VistaDirectorio) => {
    setVista(nuevaVista);
    try {
      localStorage.setItem("apsys-clientes-vista", nuevaVista);
    } catch {
      // Ignorar
    }
  };

  // Mantener cliente seleccionado válido en vista dividida
  const clienteSeleccionado =
    clientes.find((c) => c.id === clienteSeleccionadoId) ?? clientes[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Barra de Controles: Buscador + Conmutador Segmentado de Vistas */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between min-w-0">
        <div className="w-full lg:max-w-md min-w-0">
          <ClientesBuscador valorInicial={q} />
        </div>

        <div className="flex items-center gap-3 overflow-x-auto py-1 scrollbar-none shrink-0">
          <span className="hidden sm:inline text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Vista:
          </span>
          <Tabs
            variant="segmented"
            size="md"
            activeKey={vista}
            onChange={(key) => cambiarVista(key as VistaDirectorio)}
            items={[
              {
                key: "tabla",
                label: "Tabla",
                icon: Table2,
              },
              {
                key: "cuadricula",
                label: "Cuadrícula",
                icon: LayoutGrid,
              },
              {
                key: "dividida",
                label: "Vista Dividida",
                icon: SplitSquareVertical,
              },
            ]}
          />
        </div>
      </div>

      {clientes.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <div className="flex size-12 mx-auto items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-[#1f202c] dark:text-[#7aa2f7]">
            <User className="size-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {q ? `Sin resultados para «${q}»` : "No hay clientes registrados"}
          </h3>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
            {q
              ? "Prueba con otro término de búsqueda o limpia el filtro para ver todos los contactos."
              : "Comienza dando de alta al primer cliente para registrar órdenes de trabajo."}
          </p>
          {q ? (
            <Button href="/clientes" variant="outline" size="sm" className="mt-4">
              Limpiar búsqueda
            </Button>
          ) : (
            <Button href="/clientes/nuevo" variant="primary" size="sm" icon={Plus} className="mt-4">
              Registrar Nuevo Cliente
            </Button>
          )}
        </Card>
      ) : (
        <>
          {/* =========================================================================
              ALTERNATIVA 1: TABLA MAESTRO DE ALTA DENSIDAD (LINEAR / STRIPE)
              ========================================================================= */}
          {vista === "tabla" && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto scrollbar-none">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200/80 bg-zinc-50/75 dark:border-[#24283b] dark:bg-[#16161e]">
                      <th className="py-3 px-4 font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-[10px]">
                        Cliente
                      </th>
                      <th className="py-3 px-4 font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-[10px]">
                        Teléfono / WhatsApp
                      </th>
                      <th className="py-3 px-4 font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-[10px] text-center">
                        Órdenes
                      </th>
                      <th className="py-3 px-4 font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-[10px] text-right">
                        Gasto Total
                      </th>
                      <th className="py-3 px-4 font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-[10px] hidden md:table-cell">
                        Notas
                      </th>
                      <th className="py-3 px-4 font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-[10px] text-right">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-[#24283b]">
                    {clientes.map((cliente) => {
                      const rawPedidos = cliente.pedidos ?? [];
                      const pedidosActivos = rawPedidos.filter((p) => !p.anulado);
                      const totalGastado = pedidosActivos.reduce(
                        (acc, p) => acc + Number(p.total_usd || 0),
                        0,
                      );
                      const iniciales = obtenerIniciales(cliente.nombre);

                      return (
                        <tr
                          key={cliente.id}
                          className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-[#1f202c]/40 group"
                        >
                          {/* Cliente con Avatar */}
                          <td className="py-3 px-4">
                            <Link
                              href={`/clientes/${cliente.id}`}
                              className="inline-flex items-center gap-2.5 group-hover:text-blue-600 dark:group-hover:text-[#7aa2f7] transition-colors"
                            >
                              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 font-bold text-[10px] text-zinc-700 dark:bg-[#1f202c] dark:text-[#7aa2f7] border border-zinc-200 dark:border-[#2f3654]">
                                {iniciales}
                              </div>
                              <span className="font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                                {cliente.nombre}
                              </span>
                            </Link>
                          </td>

                          {/* Teléfono y WhatsApp */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {cliente.telefono ? (
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-zinc-600 dark:text-zinc-300">
                                  {cliente.telefono}
                                </span>
                                <a
                                  href={normalizarEnlaceWhatsApp(cliente.telefono, cliente.nombre)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Escribir por WhatsApp"
                                  className="inline-flex size-6 items-center justify-center rounded-md text-emerald-600 hover:bg-emerald-50 dark:text-[#9ece6a] dark:hover:bg-emerald-950/30 transition-colors"
                                >
                                  <MessageCircle className="size-3.5" />
                                </a>
                              </div>
                            ) : (
                              <span className="text-zinc-400 dark:text-zinc-600 text-[11px]">
                                Sin teléfono
                              </span>
                            )}
                          </td>

                          {/* Órdenes */}
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            {pedidosActivos.length > 0 ? (
                              <Badge variant="neutral" size="sm">
                                {pedidosActivos.length} {pedidosActivos.length === 1 ? "orden" : "órdenes"}
                              </Badge>
                            ) : (
                              <Badge variant="neutral" size="sm">
                                0 órdenes
                              </Badge>
                            )}
                          </td>

                          {/* Gasto Total */}
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span
                              className={`font-semibold font-mono ${
                                totalGastado > 0
                                  ? "text-emerald-600 dark:text-[#9ece6a]"
                                  : "text-zinc-400 dark:text-zinc-500 font-normal"
                              }`}
                            >
                              ${totalGastado.toFixed(2)}
                            </span>
                          </td>

                          {/* Notas */}
                          <td className="py-3 px-4 hidden md:table-cell max-w-xs truncate text-zinc-500 dark:text-zinc-400 text-[11px]">
                            {cliente.notas || "—"}
                          </td>

                          {/* Acciones */}
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <Link
                              href={`/clientes/${cliente.id}`}
                              className="inline-flex items-center gap-1 font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-[#f8fafc] text-xs transition-colors"
                            >
                              <span>Ver Ficha</span>
                              <ExternalLink className="size-3" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* =========================================================================
              ALTERNATIVA 2: CUADRÍCULA DE FICHAS DE CONTACTO (APPLE STYLE)
              ========================================================================= */}
          {vista === "cuadricula" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {clientes.map((cliente) => {
                const rawPedidos = cliente.pedidos ?? [];
                const pedidosActivos = rawPedidos.filter((p) => !p.anulado);
                const totalGastado = pedidosActivos.reduce(
                  (acc, p) => acc + Number(p.total_usd || 0),
                  0,
                );
                const iniciales = obtenerIniciales(cliente.nombre);
                const esRecurrente = pedidosActivos.length >= 3;

                return (
                  <Card
                    key={cliente.id}
                    disableScale
                    className="p-5 flex flex-col justify-between hover:border-zinc-300 dark:hover:border-[#2f3654] transition-all"
                  >
                    <div>
                      {/* Cabecera de la ficha */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 font-bold text-xs text-zinc-700 dark:bg-[#1f202c] dark:text-[#7aa2f7] border border-zinc-200 dark:border-[#2f3654]">
                            {iniciales}
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 line-clamp-1">
                              {cliente.nombre}
                            </h4>
                            {cliente.telefono ? (
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                                {cliente.telefono}
                              </p>
                            ) : (
                              <p className="text-xs text-zinc-400 dark:text-zinc-600 mt-0.5">
                                Sin contacto
                              </p>
                            )}
                          </div>
                        </div>

                        {esRecurrente ? (
                          <Badge variant="success" size="sm">
                            Recurrente
                          </Badge>
                        ) : pedidosActivos.length > 0 ? (
                          <Badge variant="info" size="sm">
                            Activo
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            Nuevo
                          </Badge>
                        )}
                      </div>

                      {/* Notas breves si existen */}
                      {cliente.notas && (
                        <p className="mt-3 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-[#16161e] p-2 rounded-lg border border-zinc-100 dark:border-[#24283b]">
                          {cliente.notas}
                        </p>
                      )}
                    </div>

                    {/* Footer con métricas y botón */}
                    <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-[#24283b] flex items-center justify-between">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          {pedidosActivos.length} {pedidosActivos.length === 1 ? "orden" : "órdenes"}
                        </span>
                        <span className="text-sm font-bold font-mono text-zinc-900 dark:text-zinc-100">
                          ${totalGastado.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {cliente.telefono && (
                          <a
                            href={normalizarEnlaceWhatsApp(cliente.telefono, cliente.nombre)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-[#2f3654] text-emerald-600 hover:bg-emerald-50 dark:text-[#9ece6a] dark:hover:bg-[#1f202c] transition-colors"
                            title="WhatsApp"
                          >
                            <MessageCircle className="size-4" />
                          </a>
                        )}

                        <Button href={`/clientes/${cliente.id}`} variant="outline" size="sm">
                          Ficha
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* =========================================================================
              ALTERNATIVA 3: VISTA DIVIDIDA / MASTER-DETAIL (CRM / ZENDESK STYLE)
              ========================================================================= */}
          {vista === "dividida" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Columna Izquierda: Lista de Selección Rápida */}
              <div className="lg:col-span-5 space-y-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-1">
                  Contactos ({clientes.length})
                </span>
                <div className="space-y-2 max-h-[620px] overflow-y-auto scrollbar-none pr-1">
                  {clientes.map((cliente) => {
                    const rawPedidos = cliente.pedidos ?? [];
                    const pedidosActivos = rawPedidos.filter((p) => !p.anulado);
                    const totalGastado = pedidosActivos.reduce(
                      (acc, p) => acc + Number(p.total_usd || 0),
                      0,
                    );
                    const esSeleccionado = cliente.id === clienteSeleccionado?.id;
                    const iniciales = obtenerIniciales(cliente.nombre);

                    return (
                      <button
                        key={cliente.id}
                        type="button"
                        onClick={() => setClienteSeleccionadoId(cliente.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all touch-manipulation active:scale-[0.98] ${
                          esSeleccionado
                            ? "border-blue-500 bg-blue-50/50 dark:border-[#7aa2f7] dark:bg-[#1f202c] shadow-xs"
                            : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`flex size-8 shrink-0 items-center justify-center rounded-lg font-bold text-xs border ${
                                esSeleccionado
                                  ? "bg-blue-600 text-white border-blue-500 dark:bg-[#7aa2f7] dark:text-[#16161e]"
                                  : "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-[#16161e] dark:text-[#7aa2f7] dark:border-[#24283b]"
                              }`}
                            >
                              {iniciales}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">
                                {cliente.nombre}
                              </p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                                {cliente.telefono || "Sin teléfono"}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="block text-xs font-bold font-mono text-zinc-900 dark:text-zinc-100">
                              ${totalGastado.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-zinc-400">
                              {pedidosActivos.length} ord.
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Columna Derecha: Panel de Inspección Rápido (Detalle) */}
              <div className="lg:col-span-7">
                {clienteSeleccionado ? (
                  <Card className="p-6 sticky top-20 space-y-6">
                    {/* Header del detalle */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-[#24283b]">
                      <div className="flex items-center gap-3.5">
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-zinc-100 text-base font-black text-zinc-800 dark:bg-[#1f202c] dark:text-[#7aa2f7] border border-zinc-200 dark:border-[#2f3654]">
                          {obtenerIniciales(clienteSeleccionado.nombre)}
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-zinc-900 dark:text-zinc-50">
                            {clienteSeleccionado.nombre}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            {clienteSeleccionado.telefono ? (
                              <a
                                href={normalizarEnlaceWhatsApp(
                                  clienteSeleccionado.telefono,
                                  clienteSeleccionado.nombre,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-[#9ece6a] hover:underline"
                              >
                                <MessageCircle className="size-3.5" />
                                <span>{clienteSeleccionado.telefono}</span>
                              </a>
                            ) : (
                              <span className="text-xs text-zinc-400">Sin teléfono registrado</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          href={`/clientes/${clienteSeleccionado.id}`}
                          variant="outline"
                          size="sm"
                          icon={ExternalLink}
                        >
                          Ficha Completa
                        </Button>
                      </div>
                    </div>

                    {/* Métricas del cliente */}
                    {(() => {
                      const pedidosActivos = (clienteSeleccionado.pedidos ?? []).filter(
                        (p) => !p.anulado,
                      );
                      const totalGastado = pedidosActivos.reduce(
                        (acc, p) => acc + Number(p.total_usd || 0),
                        0,
                      );
                      const ticketPromedio =
                        pedidosActivos.length > 0 ? totalGastado / pedidosActivos.length : 0;

                      return (
                        <div className="grid grid-cols-3 gap-3">
                          <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50 dark:border-[#24283b] dark:bg-[#16161e]">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              Facturado
                            </span>
                            <span className="text-base font-black font-mono text-zinc-900 dark:text-zinc-100">
                              ${totalGastado.toFixed(2)}
                            </span>
                          </div>

                          <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50 dark:border-[#24283b] dark:bg-[#16161e]">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              Órdenes
                            </span>
                            <span className="text-base font-black font-mono text-zinc-900 dark:text-zinc-100">
                              {pedidosActivos.length}
                            </span>
                          </div>

                          <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50 dark:border-[#24283b] dark:bg-[#16161e]">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              Ticket Prom.
                            </span>
                            <span className="text-base font-black font-mono text-zinc-900 dark:text-zinc-100">
                              ${ticketPromedio.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Notas operativas */}
                    {clienteSeleccionado.notas && (
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-[#24283b] dark:bg-[#16161e]">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Notas del Cliente
                        </span>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                          {clienteSeleccionado.notas}
                        </p>
                      </div>
                    )}

                    {/* Historial de órdenes de este cliente */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          Órdenes de Trabajo
                        </span>
                        <Button
                          href="/pedidos/nuevo"
                          variant="ghost"
                          size="sm"
                          icon={Plus}
                        >
                          Nueva Orden
                        </Button>
                      </div>

                      {clienteSeleccionado.pedidos && clienteSeleccionado.pedidos.length > 0 ? (
                        <div className="divide-y divide-zinc-100 dark:divide-[#24283b] rounded-xl border border-zinc-200 dark:border-[#24283b] overflow-hidden">
                          {clienteSeleccionado.pedidos.slice(0, 5).map((ped) => (
                            <div
                              key={ped.id}
                              className="p-3 flex items-center justify-between bg-white dark:bg-[#1a1b26] text-xs hover:bg-zinc-50 dark:hover:bg-[#1f202c]/50 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <Receipt className="size-3.5 text-zinc-400" />
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono">
                                  #{ped.numero_orden || ped.id.slice(0, 6)}
                                </span>
                                {ped.estado && (
                                  <Badge variant="neutral" size="sm">
                                    {ped.estado}
                                  </Badge>
                                )}
                              </div>

                              <span className="font-bold font-mono text-zinc-900 dark:text-zinc-100">
                                ${Number(ped.total_usd || 0).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center py-6 text-xs text-zinc-400 dark:text-zinc-500 rounded-xl border border-dashed border-zinc-200 dark:border-[#24283b]">
                          Este cliente aún no registra órdenes de trabajo.
                        </p>
                      )}
                    </div>
                  </Card>
                ) : null}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

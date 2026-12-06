"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  DollarSign,
  MessageCircle,
  Plus,
  Receipt,
  TrendingUp,
  User,
  UserCheck,
  Wallet,
} from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section";
import { CursorPagination } from "@/components/ui/cursor-pagination";
import { useToast } from "@/components/ui/toast";
import {
  calcularMetricasCliente,
  type ClasificacionRecurrencia,
  type PedidoHistorialInput,
} from "@/lib/clientes/historial";
import { formatearMonedaUSD } from "@/lib/moneda";
import { ESTADOS_METADATA, type EstadoPedido } from "@/lib/pedidos/estados";
import { ClientesBuscador } from "./clientes-buscador";
import { actualizarClienteRapido } from "./actions";

export type ClientePedidoResumen = {
  id: string;
  numero_orden?: number;
  total_usd: number | string;
  anulado: boolean | null;
  estado?: string;
  creado_en?: string;
  pagos?: Array<{
    monto: number | string;
    moneda: string;
  }> | null;
  tasas_cambio?:
    | { valor_bs_por_usd?: number | string }
    | Array<{ valor_bs_por_usd?: number | string }>
    | null;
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
  clienteInicialId?: string | null;
  cursorActivo?: string | number | null;
  siguienteCursor?: string | number | null;
};

const RECURRENCIA_VARIANT: Record<ClasificacionRecurrencia, BadgeVariant> = {
  "VIP / Frecuente": "success",
  Recurrente: "info",
  Ocasional: "neutral",
  Nuevo: "info",
  "Inactivo (> 60 días)": "warning",
  "Sin compras": "neutral",
};

function obtenerIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "CL";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

function normalizarEnlaceWhatsApp(
  telefono: string,
  nombre: string,
  mensajePersonalizado?: string,
): string {
  const soloDigitos = telefono.replace(/\D/g, "");
  const numCompleto = soloDigitos.startsWith("58")
    ? soloDigitos
    : `58${soloDigitos.replace(/^0/, "")}`;
  const mensaje = encodeURIComponent(
    mensajePersonalizado ??
      `Hola ${nombre}, te saludamos de APSys Taller Gráfico.`,
  );
  return `https://wa.me/${numCompleto}?text=${mensaje}`;
}

function mapearPedidosAMetricasInput(
  pedidos: ClientePedidoResumen[],
): PedidoHistorialInput[] {
  return pedidos.map((p) => {
    const tasaRel = Array.isArray(p.tasas_cambio)
      ? p.tasas_cambio[0]
      : p.tasas_cambio;
    const tasaValor = Number(tasaRel?.valor_bs_por_usd) || 40;
    const totalUsd = Number(p.total_usd || 0);

    // Si la consulta incluye `pagos` (array), calculamos deuda real;
    // si es un mock sin propiedad `pagos`, asumimos liquidado para no inventar deuda ficticia.
    const pagosMapeados = Array.isArray(p.pagos)
      ? p.pagos.map((pago) => ({
          monto: Number(pago.monto) || 0,
          moneda: (pago.moneda === "USD" ? "USD" : "VES") as "USD" | "VES",
          tasa_valor: tasaValor,
        }))
      : [{ monto: totalUsd, moneda: "USD" as const, tasa_valor: tasaValor }];

    return {
      id: p.id,
      numero_orden: p.numero_orden ?? p.id.slice(0, 6),
      creado_en: p.creado_en ?? "2026-01-01T00:00:00Z",
      estado: p.estado ?? "recibido",
      anulado: Boolean(p.anulado),
      total_usd: totalUsd,
      tasa_valor: tasaValor,
      pagos: pagosMapeados,
    };
  });
}

export function ClientesDirectorioView({
  clientes,
  q,
  clienteInicialId = null,
  cursorActivo = null,
  siguienteCursor = null,
}: Props) {
  const { toast } = useToast();
  const scrollListaRef = useRef<number>(0);

  const [listaClientes, setListaClientes] = useState(clientes);
  const [prevClientesProp, setPrevClientesProp] = useState(clientes);

  if (clientes !== prevClientesProp) {
    setPrevClientesProp(clientes);
    setListaClientes(clientes);
  }

  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState<
    string | null
  >(
    clienteInicialId && clientes.some((c) => c.id === clienteInicialId)
      ? clienteInicialId
      : clientes.length > 0
        ? clientes[0].id
        : null,
  );
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState<boolean>(
    Boolean(clienteInicialId),
  );
  const [pestanaDetalle, setPestanaDetalle] = useState<"ordenes" | "edicion">(
    "ordenes",
  );
  const [verTodasOrdenes, setVerTodasOrdenes] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [avisoDuplicado, setAvisoDuplicado] = useState<string | null>(null);
  const [mensajeEdicion, setMensajeEdicion] = useState<{
    tipo: "exito" | "error";
    texto: string;
  } | null>(null);

  const clienteSeleccionado =
    listaClientes.find((c) => c.id === clienteSeleccionadoId) ??
    listaClientes[0] ??
    null;

  const [editNombre, setEditNombre] = useState(
    clienteSeleccionado?.nombre ?? "",
  );
  const [editTelefono, setEditTelefono] = useState(
    clienteSeleccionado?.telefono ?? "",
  );
  const [editNotas, setEditNotas] = useState(clienteSeleccionado?.notas ?? "");
  const [prevClienteId, setPrevClienteId] = useState(clienteSeleccionado?.id);

  if (clienteSeleccionado && clienteSeleccionado.id !== prevClienteId) {
    setPrevClienteId(clienteSeleccionado.id);
    setEditNombre(clienteSeleccionado.nombre);
    setEditTelefono(clienteSeleccionado.telefono ?? "");
    setEditNotas(clienteSeleccionado.notas ?? "");
    setMensajeEdicion(null);
    setAvisoDuplicado(null);
    setVerTodasOrdenes(false);
  }

  const metricasSeleccionado = useMemo(() => {
    if (!clienteSeleccionado) return null;
    return calcularMetricasCliente(
      mapearPedidosAMetricasInput(clienteSeleccionado.pedidos ?? []),
    );
  }, [clienteSeleccionado]);

  const handleSeleccionarCliente = (id: string) => {
    if (typeof window !== "undefined") {
      scrollListaRef.current = window.scrollY;
    }
    setClienteSeleccionadoId(id);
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

  const guardarEdicion = async (confirmarDuplicado = false) => {
    if (!clienteSeleccionado) return;

    setIsSaving(true);
    setMensajeEdicion(null);
    if (!confirmarDuplicado) setAvisoDuplicado(null);

    try {
      const res = await actualizarClienteRapido(clienteSeleccionado.id, {
        nombre: editNombre,
        telefono: editTelefono,
        notas: editNotas,
        confirmar: confirmarDuplicado,
      });

      if (res.avisoDuplicado) {
        setAvisoDuplicado(res.avisoDuplicado);
        return;
      }

      if (res.ok) {
        setAvisoDuplicado(null);
        setMensajeEdicion({
          tipo: "exito",
          texto: "Datos actualizados exitosamente.",
        });
        toast({
          variant: "success",
          title: "Cliente actualizado",
          description: editNombre.trim(),
        });
        setListaClientes((prev) =>
          prev.map((c) =>
            c.id === clienteSeleccionado.id
              ? {
                  ...c,
                  nombre: editNombre.trim(),
                  telefono: editTelefono.trim() || null,
                  notas: editNotas.trim() || null,
                }
              : c,
          ),
        );
      } else {
        setMensajeEdicion({
          tipo: "error",
          texto: res.error || "Error al actualizar cliente.",
        });
      }
    } catch {
      setMensajeEdicion({
        tipo: "error",
        texto: "Ocurrió un error inesperado al guardar.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleGuardarCambios = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await guardarEdicion(false);
  };

  const pedidosClienteOrdenados = useMemo(() => {
    return clienteSeleccionado?.pedidos ?? [];
  }, [clienteSeleccionado]);

  const pedidosVisibles = verTodasOrdenes
    ? pedidosClienteOrdenados
    : pedidosClienteOrdenados.slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Barra de Controles: Buscador a ancho completo homologado con /pedidos */}
      <div className="flex flex-col gap-3">
        <section aria-label="Búsqueda de clientes">
          <ClientesBuscador valorInicial={q} />
        </section>

        <div className="flex items-center justify-end text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
          Mostrando{" "}
          <span className="mx-1 font-bold text-zinc-900 dark:text-zinc-100">
            {listaClientes.length}
          </span>{" "}
          {listaClientes.length === 1 ? "contacto" : "contactos"}
        </div>
      </div>

      {listaClientes.length === 0 ? (
        <EmptyState
          icon={User}
          title={
            q ? `Sin resultados para «${q}»` : "No hay clientes registrados"
          }
          description={
            q
              ? "Prueba con otro término de búsqueda o limpia el filtro para ver todos los contactos."
              : "Comienza dando de alta al primer cliente para registrar órdenes de trabajo."
          }
          actionLabel={q ? "Limpiar búsqueda" : "Registrar Nuevo Cliente"}
          actionHref={q ? "/clientes" : "/clientes/nuevo"}
          actionIcon={q ? undefined : Plus}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna Izquierda (5 cols): Lista de Selección + CursorPagination integrada */}
          <div
            className={`lg:col-span-5 ${
              mostrarDetalleMovil ? "hidden lg:block" : "block"
            }`}
          >
            <SectionHeader
              className="px-1"
              title={`Contactos (${listaClientes.length})`}
              action={
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  Toca para inspeccionar ficha
                </span>
              }
            />

            <div className="space-y-2 max-h-[640px] overflow-y-auto scrollbar-none pr-1">
              {listaClientes.map((cliente) => {
                const rawPedidos = cliente.pedidos ?? [];
                const pedidosNoAnulados = rawPedidos.filter((p) => !p.anulado);
                const totalGastado = pedidosNoAnulados.reduce(
                  (acc, p) => acc + Number(p.total_usd || 0),
                  0,
                );
                const esSeleccionado = cliente.id === clienteSeleccionado?.id;
                const iniciales = obtenerIniciales(cliente.nombre);

                return (
                  <button
                    key={cliente.id}
                    type="button"
                    aria-current={esSeleccionado ? "true" : undefined}
                    onClick={() => handleSeleccionarCliente(cliente.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-[transform,background-color,border-color] duration-150 touch-manipulation min-h-[56px] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                      esSeleccionado
                        ? "border-[#5a82d6] bg-[#f0f4fc]/70 dark:border-[#7aa2f7] dark:bg-[#1f202c] shadow-xs"
                        : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl font-bold text-xs ${
                            esSeleccionado
                              ? "bg-zinc-900 text-white dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc]"
                              : "bg-zinc-100 text-zinc-700 dark:bg-[#16161e] dark:text-zinc-300 border border-zinc-200 dark:border-[#24283b]"
                          }`}
                        >
                          {iniciales}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">
                            {cliente.nombre}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate tabular-nums">
                            {cliente.telefono || "Sin teléfono"}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="block font-bold font-mono tabular-nums text-xs text-zinc-900 dark:text-zinc-100">
                          {formatearMonedaUSD(totalGastado)}
                        </span>
                        <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                          {pedidosNoAnulados.length} ord.
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-3">
              <CursorPagination
                baseUrl="/clientes"
                searchParams={{ q }}
                cursorActivo={cursorActivo}
                siguienteCursor={siguienteCursor}
                totalEnPagina={listaClientes.length}
              />
            </div>
          </div>

          {/* Columna Derecha (7 cols): Ficha Viva Unificada */}
          <div
            className={`lg:col-span-7 ${
              mostrarDetalleMovil ? "block" : "hidden lg:block"
            }`}
          >
            {clienteSeleccionado && metricasSeleccionado ? (
              <Card className="p-6 space-y-6">
                {/* Botón de Retorno para Móvil (una sola flecha visual) */}
                <div className="lg:hidden pb-3 border-b border-zinc-100 dark:border-[#24283b]">
                  <button
                    type="button"
                    aria-label="Volver a lista de contactos"
                    onClick={handleVolverListaMovil}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#3b5998] dark:text-[#7aa2f7] hover:underline touch-manipulation min-h-[44px] active:scale-[0.98]"
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    <span>Volver a lista de contactos</span>
                  </button>
                </div>

                {/* Cabecera del Inspector con Identidad, Recurrencia y Acción Rápida */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#24283b]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-zinc-900 text-white dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc] font-black text-sm shadow-xs">
                      {obtenerIniciales(clienteSeleccionado.nombre)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight truncate">
                          {clienteSeleccionado.nombre}
                        </h2>
                        <Badge
                          variant={
                            RECURRENCIA_VARIANT[
                              metricasSeleccionado.clasificacion
                            ]
                          }
                          size="sm"
                        >
                          {metricasSeleccionado.clasificacion}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                        {clienteSeleccionado.telefono ? (
                          <a
                            href={normalizarEnlaceWhatsApp(
                              clienteSeleccionado.telefono,
                              clienteSeleccionado.nombre,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-mono font-medium text-[#2e6237] hover:underline dark:text-[#9ece6a]"
                          >
                            <MessageCircle className="size-3.5" />
                            <span>{clienteSeleccionado.telefono}</span>
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-400">
                            Sin teléfono registrado
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      href={`/pedidos/nuevo?cliente_id=${clienteSeleccionado.id}`}
                      variant="primary"
                      size="sm"
                      icon={Plus}
                      className="w-full sm:w-auto"
                    >
                      Nueva Orden
                    </Button>
                  </div>
                </div>

                {/* Tira Métrica Plana de 4 Indicadores (Facturado, Saldo, Órdenes, Ticket Prom.) */}
                <KpiStrip
                  columns={4}
                  items={[
                    {
                      title: "Facturado",
                      value: formatearMonedaUSD(
                        metricasSeleccionado.total_gastado_usd,
                      ),
                      subtitle: "Acumulado histórico",
                      icon: DollarSign,
                    },
                    {
                      title: "Por Cobrar",
                      variant:
                        metricasSeleccionado.saldo_pendiente_usd > 0
                          ? "danger"
                          : "success",
                      value: formatearMonedaUSD(
                        metricasSeleccionado.saldo_pendiente_usd,
                      ),
                      subtitle:
                        metricasSeleccionado.saldo_pendiente_usd > 0 &&
                        clienteSeleccionado.telefono ? (
                          <a
                            href={normalizarEnlaceWhatsApp(
                              clienteSeleccionado.telefono,
                              clienteSeleccionado.nombre,
                              `Hola ${clienteSeleccionado.nombre}, te contactamos de APSys respecto a tu saldo pendiente de ${formatearMonedaUSD(metricasSeleccionado.saldo_pendiente_usd)} USD.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#2e6237] hover:underline dark:text-[#9ece6a]"
                          >
                            <MessageCircle className="size-3" />
                            Cobrar por WhatsApp
                          </a>
                        ) : metricasSeleccionado.saldo_pendiente_usd > 0 ? (
                          "Pendiente de cobro"
                        ) : (
                          "Al día"
                        ),
                      icon: Wallet,
                    },
                    {
                      title: "Órdenes",
                      value: String(metricasSeleccionado.total_pedidos_activos),
                      subtitle: "Órdenes registradas",
                      icon: Receipt,
                    },
                    {
                      title: "Ticket Prom.",
                      value: formatearMonedaUSD(
                        metricasSeleccionado.ticket_promedio_usd,
                      ),
                      subtitle: "Promedio por orden",
                      icon: TrendingUp,
                    },
                  ]}
                />

                {/* Pestañas de Navegación Interna */}
                <div className="border-b border-zinc-100 dark:border-[#24283b] pb-2">
                  <Tabs
                    variant="segmented"
                    size="md"
                    activeKey={pestanaDetalle}
                    onChange={(key) =>
                      setPestanaDetalle(key as "ordenes" | "edicion")
                    }
                    items={[
                      {
                        key: "ordenes",
                        label: `Órdenes de Trabajo (${
                          clienteSeleccionado.pedidos?.length || 0
                        })`,
                        icon: Receipt,
                      },
                      {
                        key: "edicion",
                        label: "Editar Datos y Notas",
                        icon: UserCheck,
                      },
                    ]}
                  />
                </div>

                {/* Pestaña 1: Historial Completo de Órdenes */}
                {pestanaDetalle === "ordenes" && (
                  <div className="space-y-4">
                    {clienteSeleccionado.notas && (
                      <div className="border-b border-zinc-100 pb-3.5 dark:border-[#24283b]">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Notas del Cliente
                        </span>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                          {clienteSeleccionado.notas}
                        </p>
                      </div>
                    )}

                    <div className="space-y-3">
                      <SectionHeader
                        title={
                          verTodasOrdenes
                            ? `Historial Completo (${pedidosClienteOrdenados.length})`
                            : "Órdenes de Trabajo Recientes"
                        }
                        action={
                          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                            Comanda técnica y estado
                          </span>
                        }
                      />

                      {pedidosVisibles.length > 0 ? (
                        <>
                          <div className="divide-y divide-zinc-100 border-y border-zinc-100 dark:divide-[#24283b] dark:border-[#24283b]">
                            {pedidosVisibles.map((ped) => {
                              const metaEstado =
                                ESTADOS_METADATA[ped.estado as EstadoPedido];

                              return (
                                <div
                                  key={ped.id}
                                  className="py-3 flex items-center justify-between text-xs hover:bg-zinc-50/70 dark:hover:bg-[#1f202c]/40 transition-colors gap-3 px-1"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Receipt className="size-3.5 text-zinc-400 shrink-0" />
                                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono tabular-nums shrink-0">
                                      #{ped.numero_orden || ped.id.slice(0, 6)}
                                    </span>
                                    {ped.anulado ? (
                                      <Badge variant="danger" size="sm">
                                        Anulada
                                      </Badge>
                                    ) : ped.estado ? (
                                      <Badge
                                        variant={
                                          ped.estado === "listo"
                                            ? "success"
                                            : ped.estado === "en_produccion"
                                              ? "warning"
                                              : ped.estado === "recibido"
                                                ? "info"
                                                : ped.estado === "cancelado"
                                                  ? "danger"
                                                  : "neutral"
                                        }
                                        size="sm"
                                      >
                                        {metaEstado?.label ?? ped.estado}
                                      </Badge>
                                    ) : null}
                                  </div>

                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                                      {formatearMonedaUSD(
                                        Number(ped.total_usd || 0),
                                      )}
                                    </span>
                                    <Button
                                      href={`/comanda/${ped.id}?volver=/clientes`}
                                      variant="outline"
                                      size="sm"
                                      icon={Receipt}
                                    >
                                      Comanda
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {pedidosClienteOrdenados.length > 8 && (
                            <div className="flex justify-center pt-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setVerTodasOrdenes((prev) => !prev)
                                }
                              >
                                {verTodasOrdenes
                                  ? "Mostrar solo las 8 más recientes"
                                  : `Ver las ${pedidosClienteOrdenados.length} órdenes`}
                              </Button>
                            </div>
                          )}
                        </>
                      ) : (
                        <EmptyState
                          icon={Receipt}
                          title="Sin órdenes registradas"
                          description="Este cliente aún no registra órdenes de trabajo."
                          actionLabel="Crear Primera Orden"
                          actionHref={`/pedidos/nuevo?cliente_id=${clienteSeleccionado.id}`}
                          actionIcon={Plus}
                          className="py-8"
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Pestaña 2: Edición Inmediata de Datos y Notas con validación de duplicado */}
                {pestanaDetalle === "edicion" && (
                  <form onSubmit={handleGuardarCambios} className="space-y-4">
                    {mensajeEdicion && (
                      <Alert
                        variant={
                          mensajeEdicion.tipo === "exito" ? "success" : "danger"
                        }
                      >
                        {mensajeEdicion.texto}
                      </Alert>
                    )}

                    {avisoDuplicado && (
                      <Alert variant="warning" title="Teléfono ya registrado">
                        <div className="space-y-2.5">
                          <p>{avisoDuplicado}</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            isLoading={isSaving}
                            onClick={() => guardarEdicion(true)}
                          >
                            Guardar de todas formas
                          </Button>
                        </div>
                      </Alert>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit_nombre"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Nombre Completo o Razón Social
                      </label>
                      <Input
                        id="edit_nombre"
                        type="text"
                        required
                        value={editNombre}
                        onChange={(e) => setEditNombre(e.target.value)}
                        placeholder="Ej. Inversiones Gráficas C.A."
                        sizeVariant="lg"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit_telefono"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Teléfono (con WhatsApp)
                      </label>
                      <Input
                        id="edit_telefono"
                        type="tel"
                        value={editTelefono}
                        onChange={(e) => setEditTelefono(e.target.value)}
                        placeholder="Ej. 04141234567"
                        sizeVariant="lg"
                        className="font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit_notas"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Notas u Observaciones Operativas
                      </label>
                      <textarea
                        id="edit_notas"
                        rows={3}
                        value={editNotas}
                        onChange={(e) => setEditNotas(e.target.value)}
                        placeholder="Preferencias de color, entregas, acuerdos comerciales..."
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#7aa2f7] focus:ring-1 focus:ring-[#7aa2f7] dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] resize-none"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        isLoading={isSaving}
                        className="w-full sm:w-auto min-h-[44px]"
                      >
                        {isSaving ? "Guardando..." : "Guardar Cambios"}
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  Loader2,
  MessageCircle,
  Plus,
  Receipt,
  TrendingUp,
  User,
  UserCheck,
} from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { Card, KpiCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ClientesBuscador } from "./clientes-buscador";
import { actualizarClienteRapido } from "./actions";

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
  // Lista local reactiva para reflejar ediciones inline inmediatas
  const [listaClientes, setListaClientes] = useState(clientes);
  const [prevClientesProp, setPrevClientesProp] = useState(clientes);

  if (clientes !== prevClientesProp) {
    setPrevClientesProp(clientes);
    setListaClientes(clientes);
  }

  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState<string | null>(
    clientes.length > 0 ? clientes[0].id : null,
  );
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState<boolean>(false);
  const [pestanaDetalle, setPestanaDetalle] = useState<"ordenes" | "edicion">("ordenes");

  const [isSaving, setIsSaving] = useState(false);
  const [mensajeEdicion, setMensajeEdicion] = useState<{
    tipo: "exito" | "error";
    texto: string;
  } | null>(null);

  // Mantener cliente seleccionado válido
  const clienteSeleccionado =
    listaClientes.find((c) => c.id === clienteSeleccionadoId) ?? listaClientes[0] ?? null;

  // Estado del formulario de edición en línea
  const [editNombre, setEditNombre] = useState(clienteSeleccionado?.nombre ?? "");
  const [editTelefono, setEditTelefono] = useState(clienteSeleccionado?.telefono ?? "");
  const [editNotas, setEditNotas] = useState(clienteSeleccionado?.notas ?? "");
  const [prevClienteId, setPrevClienteId] = useState(clienteSeleccionado?.id);

  if (clienteSeleccionado && clienteSeleccionado.id !== prevClienteId) {
    setPrevClienteId(clienteSeleccionado.id);
    setEditNombre(clienteSeleccionado.nombre);
    setEditTelefono(clienteSeleccionado.telefono ?? "");
    setEditNotas(clienteSeleccionado.notas ?? "");
    setMensajeEdicion(null);
  }

  const handleSeleccionarCliente = (id: string) => {
    setClienteSeleccionadoId(id);
    setMostrarDetalleMovil(true);
  };

  const handleVolverListaMovil = () => {
    setMostrarDetalleMovil(false);
  };

  const handleGuardarCambios = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clienteSeleccionado) return;

    setIsSaving(true);
    setMensajeEdicion(null);

    try {
      const res = await actualizarClienteRapido(clienteSeleccionado.id, {
        nombre: editNombre,
        telefono: editTelefono,
        notas: editNotas,
      });
      if (res.ok) {
        setMensajeEdicion({
          tipo: "exito",
          texto: "Datos actualizados exitosamente.",
        });
        // Reflejar de inmediato en la lista local reactiva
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

  return (
    <div className="space-y-6">
      {/* Barra de Controles: Buscador + Contador de Contactos */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-w-0">
        <div className="w-full sm:max-w-md min-w-0">
          <ClientesBuscador valorInicial={q} />
        </div>

        <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium shrink-0">
          Mostrando <span className="font-bold font-mono text-zinc-900 dark:text-zinc-100">{listaClientes.length}</span>{" "}
          {listaClientes.length === 1 ? "contacto" : "contactos"}
        </div>
      </div>

      {listaClientes.length === 0 ? (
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
            <Button
              href="/clientes/nuevo"
              variant="primary"
              size="sm"
              icon={Plus}
              className="mt-4"
            >
              Registrar Nuevo Cliente
            </Button>
          )}
        </Card>
      ) : (
        /* =========================================================================
            VISTA DIVIDIDA DEFINITIVA / MASTER-DETAIL CON FICHA VIVA INTEGRADA
            ========================================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna Izquierda: Lista de Selección de Contactos */}
          <div
            className={`lg:col-span-5 space-y-2 ${
              mostrarDetalleMovil ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Contactos ({listaClientes.length})
              </span>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Toca para inspeccionar ficha
              </span>
            </div>

            <div className="space-y-2 max-h-[640px] overflow-y-auto scrollbar-none pr-1">
              {listaClientes.map((cliente) => {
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
                    onClick={() => handleSeleccionarCliente(cliente.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all touch-manipulation min-h-[52px] active:scale-[0.98] ${
                      esSeleccionado
                        ? "border-blue-500 bg-blue-50/50 dark:border-[#7aa2f7] dark:bg-[#1f202c] shadow-xs"
                        : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl font-bold text-xs ${
                            esSeleccionado
                              ? "bg-blue-600 text-white dark:bg-[#7aa2f7] dark:text-[#16161e]"
                              : "bg-zinc-100 text-zinc-700 dark:bg-[#16161e] dark:text-zinc-300 border border-zinc-200 dark:border-[#24283b]"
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
                        <span className="block font-bold font-mono text-xs text-zinc-900 dark:text-zinc-100">
                          ${totalGastado.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                          {pedidosActivos.length} ord.
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Columna Derecha: Ficha Viva de Inspección y Edición */}
          <div
            className={`lg:col-span-7 ${
              mostrarDetalleMovil ? "block" : "hidden lg:block"
            }`}
          >
            {clienteSeleccionado ? (
              <Card className="p-6 space-y-6">
                {/* Botón de Retorno para Móvil */}
                <div className="lg:hidden pb-3 border-b border-zinc-100 dark:border-[#24283b]">
                  <button
                    type="button"
                    onClick={handleVolverListaMovil}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-[#7aa2f7] hover:underline touch-manipulation min-h-[44px] active:scale-[0.98]"
                  >
                    <ArrowLeft className="size-4" />
                    <span>← Volver a lista de contactos</span>
                  </button>
                </div>

                {/* Cabecera del Inspector con Identidad y Acción Rápida */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#24283b]">
                  <div className="flex items-center gap-3.5">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white dark:bg-[#7aa2f7] dark:text-[#16161e] font-black text-sm shadow-xs">
                      {obtenerIniciales(clienteSeleccionado.nombre)}
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                        {clienteSeleccionado.nombre}
                      </h2>
                      <div className="flex items-center gap-2.5 mt-0.5">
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

                {/* Métricas de cliente estandarizadas con KpiCard size="sm" */}
                {(() => {
                  const pedidosActivos = (
                    clienteSeleccionado.pedidos ?? []
                  ).filter((p) => !p.anulado);
                  const totalGastado = pedidosActivos.reduce(
                    (acc, p) => acc + Number(p.total_usd || 0),
                    0,
                  );
                  const ticketPromedio =
                    pedidosActivos.length > 0
                      ? totalGastado / pedidosActivos.length
                      : 0;

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <KpiCard
                        size="sm"
                        title="Facturado"
                        value={`$${totalGastado.toFixed(2)}`}
                        subtitle={`${pedidosActivos.length} órdenes`}
                        icon={DollarSign}
                      />

                      <KpiCard
                        size="sm"
                        title="Órdenes"
                        value={String(pedidosActivos.length)}
                        subtitle="Pedidos activos"
                        icon={Receipt}
                      />

                      <KpiCard
                        size="sm"
                        title="Ticket Prom."
                        value={`$${ticketPromedio.toFixed(2)}`}
                        subtitle="Promedio por orden"
                        icon={TrendingUp}
                      />
                    </div>
                  );
                })()}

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

                {/* Pestaña 1: Historial de Órdenes con Enlace y Botón de Comanda */}
                {pestanaDetalle === "ordenes" && (
                  <div className="space-y-4">
                    {clienteSeleccionado.notas && (
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-[#24283b] dark:bg-[#16161e]">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Notas del Cliente
                        </span>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                          {clienteSeleccionado.notas}
                        </p>
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          Órdenes de Trabajo Recientes
                        </span>
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                          Comanda técnica y estado
                        </span>
                      </div>

                      {clienteSeleccionado.pedidos &&
                      clienteSeleccionado.pedidos.length > 0 ? (
                        <div className="divide-y divide-zinc-100 dark:divide-[#24283b] rounded-xl border border-zinc-200 dark:border-[#24283b] overflow-hidden">
                          {clienteSeleccionado.pedidos
                            .slice(0, 8)
                            .map((ped) => (
                              <div
                                key={ped.id}
                                className="p-3 flex items-center justify-between bg-white dark:bg-[#1a1b26] text-xs hover:bg-zinc-50 dark:hover:bg-[#1f202c]/50 transition-colors gap-3"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <Receipt className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono shrink-0">
                                    #{ped.numero_orden || ped.id.slice(0, 6)}
                                  </span>
                                  {ped.estado && (
                                    <Badge
                                      variant={
                                        ped.estado === "listo"
                                          ? "success"
                                          : ped.estado === "en_produccion"
                                            ? "warning"
                                            : "neutral"
                                      }
                                      size="sm"
                                    >
                                      {ped.estado}
                                    </Badge>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="font-bold font-mono text-zinc-900 dark:text-zinc-100">
                                    ${Number(ped.total_usd || 0).toFixed(2)}
                                  </span>
                                  <Link
                                    href={`/comanda/${ped.id}?volver=/clientes`}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-[11px] font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300 dark:hover:bg-[#252b42] touch-manipulation active:scale-[0.98]"
                                    title={`Ver comanda técnica de orden #${ped.numero_orden || ped.id.slice(0, 6)}`}
                                  >
                                    <Receipt className="size-3 text-zinc-500 dark:text-zinc-400" />
                                    <span>Comanda</span>
                                  </Link>
                                </div>
                              </div>
                            ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 px-4 rounded-xl border border-dashed border-zinc-200 dark:border-[#24283b]">
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 mb-3">
                            Este cliente aún no registra órdenes de trabajo.
                          </p>
                          <Button
                            href={`/pedidos/nuevo?cliente_id=${clienteSeleccionado.id}`}
                            variant="outline"
                            size="sm"
                            icon={Plus}
                          >
                            Crear Primera Orden
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Pestaña 2: Edición Inmediata de Datos y Notas */}
                {pestanaDetalle === "edicion" && (
                  <form onSubmit={handleGuardarCambios} className="space-y-4">
                    {mensajeEdicion && (
                      <div
                        className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${
                          mensajeEdicion.tipo === "exito"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                            : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                        }`}
                      >
                        {mensajeEdicion.tipo === "exito" ? (
                          <CheckCircle2 className="size-4 shrink-0" />
                        ) : (
                          <AlertCircle className="size-4 shrink-0" />
                        )}
                        <span>{mensajeEdicion.texto}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit_nombre"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Nombre Completo o Razón Social
                      </label>
                      <input
                        id="edit_nombre"
                        type="text"
                        required
                        value={editNombre}
                        onChange={(e) => setEditNombre(e.target.value)}
                        placeholder="Ej. Inversiones Gráficas C.A."
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-base sm:text-xs text-zinc-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-100 dark:focus:border-[#7aa2f7] dark:focus:ring-[#7aa2f7] min-h-[44px]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit_telefono"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Teléfono (con WhatsApp)
                      </label>
                      <input
                        id="edit_telefono"
                        type="tel"
                        value={editTelefono}
                        onChange={(e) => setEditTelefono(e.target.value)}
                        placeholder="Ej. 04141234567"
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-base sm:text-xs text-zinc-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-100 dark:focus:border-[#7aa2f7] dark:focus:ring-[#7aa2f7] min-h-[44px] font-mono"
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
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-base sm:text-xs text-zinc-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-100 dark:focus:border-[#7aa2f7] dark:focus:ring-[#7aa2f7] resize-none"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        disabled={isSaving}
                        className="w-full sm:w-auto min-h-[44px]"
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            <span>Guardando...</span>
                          </>
                        ) : (
                          <span>Guardar Cambios</span>
                        )}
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

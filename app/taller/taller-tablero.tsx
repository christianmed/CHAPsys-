"use client";

import {
  Camera,
  Clock,
  ExternalLink,
  HandCoins,
  Package,
  PackageCheck,
  Play,
  Printer,
  RotateCcw,
  Search,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { cambiarEstadoPedido } from "@/app/pedidos/actions";
import { sanearTerminoBusquedaOrden } from "@/lib/pedidos/busqueda";
import { BotonAvisoWhatsApp } from "@/app/pedidos/boton-aviso-whatsapp";
import { PageHeader } from "@/components/shell/page-header";
import { CamaraEscanerModal } from "./camara-escaner-modal";
import { CobrarYEntregarModal } from "./cobrar-entregar-modal";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { formatearMonedaUSD } from "@/lib/moneda";
import {
  ESTADOS_METADATA,
  type EstadoPedido,
  obtenerSiguienteEstadoSugerido,
} from "@/lib/pedidos/estados";
import { obtenerEstilosTarjetaTaller } from "@/lib/taller/estilos-tarjeta";
import {
  mapearPedidosTaller,
  type PedidoTaller,
  type PedidoTallerItem,
  type PedidoTallerRaw,
} from "@/lib/pedidos/taller-mapper";

export type { PedidoTaller, PedidoTallerItem };

type Props = {
  pedidosIniciales: PedidoTaller[];
  rolUsuario: string;
  tabInicial?: TabEstado;
};

type TabEstado = "activos" | "recibido" | "en_produccion" | "listo";

function formatoTiempo(fechaIso: string): string {
  try {
    const fecha = new Date(fechaIso);
    const ahora = new Date();
    const diffMin = Math.floor((ahora.getTime() - fecha.getTime()) / (1000 * 60));

    if (diffMin < 1) return "Justo ahora";
    if (diffMin < 60) return `Hace ${diffMin} min`;
    const diffHoras = Math.floor(diffMin / 60);
    if (diffHoras < 24) return `Hace ${diffHoras} h`;
    const diffDias = Math.floor(diffHoras / 24);
    return `Hace ${diffDias} d`;
  } catch {
    return "";
  }
}

export function TallerTablero({
  pedidosIniciales,
  tabInicial = "activos",
}: Props) {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const tabParam = searchParams.get("tab") as TabEstado | null;

  const tabValidoDesdeUrl: TabEstado | null =
    tabParam === "activos" ||
    tabParam === "recibido" ||
    tabParam === "en_produccion" ||
    tabParam === "listo"
      ? tabParam
      : null;

  const [tabActual, setTabActual] = useState<TabEstado>(
    tabValidoDesdeUrl ?? tabInicial,
  );
  const [prevTabUrl, setPrevTabUrl] = useState<TabEstado | null>(
    tabValidoDesdeUrl,
  );

  // Sincronizar reactivamente cuando cambia la URL desde enlaces externos o tarjetas KPI
  if (tabValidoDesdeUrl !== prevTabUrl) {
    setPrevTabUrl(tabValidoDesdeUrl);
    if (tabValidoDesdeUrl) {
      setTabActual(tabValidoDesdeUrl);
    }
  }

  const cambiarTab = (nuevaTab: TabEstado) => {
    setTabActual(nuevaTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nuevaTab === "activos") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", nuevaTab);
      }
      window.history.replaceState(null, "", url.toString());
    }
  };
  const [busqueda, setBusqueda] = useState("");
  const [modalCamaraAbierto, setModalCamaraAbierto] = useState(false);
  const [pedidoParaCobrar, setPedidoParaCobrar] = useState<PedidoTaller | null>(null);
  const [prevPedidosIniciales, setPrevPedidosIniciales] = useState(pedidosIniciales);
  const [pedidos, setPedidos] = useState<PedidoTaller[]>(pedidosIniciales);
  const [idEnProceso, setIdEnProceso] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Sincronizar reactivamente si pedidosIniciales cambia
  if (pedidosIniciales !== prevPedidosIniciales) {
    setPrevPedidosIniciales(pedidosIniciales);
    setPedidos(pedidosIniciales);
  }

  // Recarga reactiva en cliente sin bloquear el servidor Next.js
  const recargarPedidosCliente = async () => {
    try {
      const supabase = createClient();
      const { data: pedidosRaw } = await supabase
        .from("pedidos")
        .select(
          `
          id,
          numero_orden,
          estado,
          total_usd,
          creado_en,
          listo_en,
          entregado_en,
          anulado,
          cliente_id,
          clientes (
            nombre,
            telefono
          ),
          pagos (
            monto,
            moneda
          ),
          tasas_cambio (
            valor_bs_por_usd
          ),
          pedido_items (
            id,
            cantidad,
            descripcion,
            dimensiones,
            acabados,
            servicios (
              nombre
            )
          )
        `,
        )
        .eq("anulado", false)
        .order("creado_en", { ascending: true })
        .returns<PedidoTallerRaw[]>();

      if (pedidosRaw) {
        setPedidos(mapearPedidosTaller(pedidosRaw));
      }
    } catch {
      // Si falla en cliente, fallback suave
    }
  };

  // Suscripción automática en tiempo real: cuando se crea o actualiza un pedido en Supabase,
  // la pantalla de taller se actualiza inmediatamente en cliente vía WebSocket.
  useEffect(() => {
    const supabase = createClient();
    const canal = supabase
      .channel("taller-realtime-pedidos")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pedidos",
        },
        () => {
          recargarPedidosCliente();
        },
      )
      .subscribe();

    // Sondeo de respaldo cada 5 segundos para actualización continua en taller
    const temporizador = setInterval(() => {
      recargarPedidosCliente();
    }, 5000);

    return () => {
      supabase.removeChannel(canal);
      clearInterval(temporizador);
    };
  }, []);

  // Conteo reactivo por estado
  const conteoRecibido = pedidos.filter((p) => p.estado === "recibido").length;
  const conteoProduccion = pedidos.filter((p) => p.estado === "en_produccion").length;
  const conteoListo = pedidos.filter((p) => p.estado === "listo").length;
  const conteoActivos = conteoRecibido + conteoProduccion + conteoListo;

  // Clases dinámicas de pestañas segmentadas según estado activo y tema Tokyo Night
  const getTabButtonClass = (isActivo: boolean) =>
    `inline-flex shrink-0 items-center justify-center gap-2 rounded-lg h-8 px-3.5 text-xs font-medium transition-all duration-150 touch-manipulation active:scale-[0.97] ${
      isActivo
        ? "bg-zinc-900 font-semibold text-white shadow-xs dark:border dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc]"
        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-[#f8fafc]"
    }`;

  // Filtrado de pedidos según la pestaña y la búsqueda
  const busquedaObj = sanearTerminoBusquedaOrden(busqueda);
  const terminoLimpio = busquedaObj.terminoLimpio.toLowerCase();
  const numeroBuscado = busquedaObj.numeroOrden;

  const pedidosFiltrados = pedidos.filter((pedido) => {
    // Filtro por pestaña
    if (tabActual === "recibido" && pedido.estado !== "recibido") return false;
    if (tabActual === "en_produccion" && pedido.estado !== "en_produccion") return false;
    if (tabActual === "listo" && pedido.estado !== "listo") return false;
    if (tabActual === "activos") {
      if (pedido.estado !== "recibido" && pedido.estado !== "en_produccion" && pedido.estado !== "listo") {
        return false;
      }
    }

    // Filtro por término de búsqueda (escáner USB o tecleo rápido)
    if (!busqueda.trim()) return true;

    if (busquedaObj.esNumeroOrden && numeroBuscado !== null) {
      return pedido.numero_orden === numeroBuscado;
    }

    const numStr = `ord-${String(pedido.numero_orden).padStart(4, "0")}`.toLowerCase();
    const soloNum = String(pedido.numero_orden);
    const clienteNombre = (pedido.clientes?.nombre ?? "").toLowerCase();

    return (
      numStr.includes(terminoLimpio) ||
      soloNum.includes(terminoLimpio) ||
      clienteNombre.includes(terminoLimpio)
    );
  });

  const handleAvanzar = (pedido: PedidoTaller) => {
    // Si el pedido está listo y tiene saldo pendiente, activar modal de cobro y entrega
    if (pedido.estado === "listo" && (pedido.saldo_usd ?? 0) > 0) {
      setPedidoParaCobrar(pedido);
      return;
    }

    const estadoAnterior = pedido.estado;
    const siguiente = obtenerSiguienteEstadoSugerido(pedido.estado);
    if (!siguiente) return;

    setIdEnProceso(pedido.id);
    setErrorFeedback(null);

    startTransition(async () => {
      const res = await cambiarEstadoPedido(pedido.id, siguiente);
      setIdEnProceso(null);

      if (res.ok) {
        setPedidos((prev) =>
          prev.map((p) => (p.id === pedido.id ? { ...p, estado: siguiente } : p)),
        );
        const ordLabel = `#ORD-${String(pedido.numero_orden).padStart(4, "0")}`;
        toast({
          variant: "success",
          title: `${ordLabel} → ${ESTADOS_METADATA[siguiente].label}`,
          description: pedido.clientes?.nombre ?? undefined,
          action: {
            label: "Deshacer",
            onClick: () => {
              startTransition(async () => {
                const rev = await cambiarEstadoPedido(pedido.id, estadoAnterior);
                if (rev.ok) {
                  setPedidos((prev) =>
                    prev.map((p) =>
                      p.id === pedido.id ? { ...p, estado: estadoAnterior } : p,
                    ),
                  );
                  toast({
                    variant: "info",
                    title: `Revertido a ${ESTADOS_METADATA[estadoAnterior].label}`,
                    description: ordLabel,
                  });
                }
              });
            },
          },
        });
      } else {
        setErrorFeedback(res.error ?? "No se pudo actualizar el estado");
      }
    });
  };

  const handleRetroceder = (pedido: PedidoTaller, estadoDestino: EstadoPedido) => {
    const estadoAnterior = pedido.estado;
    setIdEnProceso(pedido.id);
    setErrorFeedback(null);

    startTransition(async () => {
      const res = await cambiarEstadoPedido(pedido.id, estadoDestino);
      setIdEnProceso(null);

      if (res.ok) {
        setPedidos((prev) =>
          prev.map((p) => (p.id === pedido.id ? { ...p, estado: estadoDestino } : p)),
        );
        const ordLabel = `#ORD-${String(pedido.numero_orden).padStart(4, "0")}`;
        toast({
          variant: "info",
          title: `${ordLabel} → ${ESTADOS_METADATA[estadoDestino].label}`,
          action: {
            label: "Deshacer",
            onClick: () => {
              startTransition(async () => {
                const rev = await cambiarEstadoPedido(pedido.id, estadoAnterior);
                if (rev.ok) {
                  setPedidos((prev) =>
                    prev.map((p) =>
                      p.id === pedido.id ? { ...p, estado: estadoAnterior } : p,
                    ),
                  );
                }
              });
            },
          },
        });
      } else {
        setErrorFeedback(res.error ?? "No se pudo retroceder el estado");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Cabecera unificada consistente con el resto de la aplicación */}
      <PageHeader
        title="Taller y Producción"
        description="Control táctil rápido para impresores y ensambladores (≤ 2 toques)."
        actions={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Input
                type="search"
                enterKeyHint="search"
                icon={Search}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Escanear comanda o # orden..."
                aria-label="Escanear comanda en taller"
                sizeVariant="md"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setModalCamaraAbierto(true)}
              aria-label="Escanear con cámara móvil"
              title="Escanear con cámara"
              className="px-2.5 shrink-0"
            >
              <Camera className="size-4" aria-hidden="true" />
            </Button>
          </div>
        }
      />

      {modalCamaraAbierto && (
        <CamaraEscanerModal
          abierto={modalCamaraAbierto}
          onCerrar={() => setModalCamaraAbierto(false)}
          onOrdenDetectada={(num) => setBusqueda(String(num))}
        />
      )}

      {errorFeedback && (
        <Alert variant="danger">
          {errorFeedback}
        </Alert>
      )}

      {/* Barra de estado del flujo de taller */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex items-center gap-2.5 text-xs">
          <Badge variant="success" size="sm">
            En vivo
          </Badge>
          <span className="font-bold text-zinc-800 dark:text-zinc-200">
            Flujo de Producción Táctil
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#5a82d6] dark:bg-[#7aa2f7]" />
            Recibido
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#cf9b4e] dark:bg-[#e0af68]" />
            En Producción
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#4f8a5a] dark:bg-[#9ece6a]" />
            Listos
          </span>
        </div>
      </Card>

      {/* Selector de pestañas segmentado consistente con Pedidos y Recordatorios */}
      <nav aria-label="Filtro de estados de taller" className="py-1">
        <div className="flex flex-wrap sm:inline-flex sm:flex-nowrap items-center gap-1 rounded-xl border border-zinc-200/80 bg-zinc-100/90 p-1 min-w-0 max-w-full dark:border-[#24283b] dark:bg-[#16161e]">
          <button
            type="button"
            aria-pressed={tabActual === "activos"}
            onClick={() => cambiarTab("activos")}
            className={getTabButtonClass(tabActual === "activos")}
          >
            <span>Activos en Taller</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                tabActual === "activos"
                  ? "bg-white/20 text-white"
                  : "bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs dark:bg-[#1f202c] dark:border-[#2f3654] dark:text-[#f8fafc]"
              }`}
            >
              {conteoActivos}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={tabActual === "recibido"}
            onClick={() => cambiarTab("recibido")}
            className={getTabButtonClass(tabActual === "recibido")}
          >
            <span>Recibido</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                tabActual === "recibido"
                  ? "bg-white/20 text-white"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-[#7aa2f7]"
              }`}
            >
              {conteoRecibido}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={tabActual === "en_produccion"}
            onClick={() => cambiarTab("en_produccion")}
            className={getTabButtonClass(tabActual === "en_produccion")}
          >
            <span>En Producción</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                tabActual === "en_produccion"
                  ? "bg-white/20 text-white"
                  : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-[#e0af68]"
              }`}
            >
              {conteoProduccion}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={tabActual === "listo"}
            onClick={() => cambiarTab("listo")}
            className={getTabButtonClass(tabActual === "listo")}
          >
            <span>Listos para Retiro</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                tabActual === "listo"
                  ? "bg-white/20 text-white"
                  : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-[#9ece6a]"
              }`}
            >
              {conteoListo}
            </span>
          </button>
        </div>
      </nav>

      {/* Listado de tarjetas de taller */}
      {pedidosFiltrados.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No hay órdenes en este estado"
          description={
            busqueda
              ? `No se encontró ninguna orden que coincida con "${busqueda}".`
              : "Todas las órdenes asignadas a esta categoría han sido procesadas."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pedidosFiltrados.map((pedido) => {
            const numeroFormateado = `ORD-${String(pedido.numero_orden).padStart(4, "0")}`;
            const metaEstado = ESTADOS_METADATA[pedido.estado];
            const cargandoEste = isPending && idEnProceso === pedido.id;
            const estilos = obtenerEstilosTarjetaTaller(pedido.estado);

            return (
              <article
                key={pedido.id}
                data-testid={`taller-card-${pedido.numero_orden}`}
                className={`flex flex-col justify-between rounded-2xl p-5 shadow-sm transition hover:shadow-md ${estilos.cardContainer}`}
              >
                <div className="space-y-3">
                  {/* Cabecera de la tarjeta */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-2xl font-black tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
                          {numeroFormateado}
                        </span>
                        <Link
                          href={`/comanda/${pedido.id}?volver=/taller`}
                          target="_blank"
                          aria-label={`Ver comanda de ${numeroFormateado}`}
                          className="inline-flex size-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:border-[#24283b] dark:text-zinc-400 dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                        <Clock className="size-3" />
                        <span suppressHydrationWarning>{formatoTiempo(pedido.creado_en)}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${metaEstado.badgeColor}`}
                    >
                      {metaEstado.label}
                    </span>
                  </div>

                  {/* Datos del cliente */}
                  <div className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-sm dark:bg-[#16161e]">
                    <User className="size-4 shrink-0 text-zinc-400" />
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {pedido.clientes?.nombre ?? "Cliente sin registrar"}
                    </span>
                    {pedido.clientes?.telefono && (
                      <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 ml-auto shrink-0">
                        {pedido.clientes.telefono}
                      </span>
                    )}
                  </div>

                  {/* Lista de ítems a producir (divisores limpios sin card-in-a-card) */}
                  <div className="space-y-2 border-t border-zinc-100 pt-3 dark:border-[#24283b]">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                      Materiales y Especificaciones ({pedido.items.length})
                    </h3>
                    <ul className="divide-y divide-zinc-100 dark:divide-[#24283b]">
                      {pedido.items.map((item, idx) => {
                        const tieneMedidas =
                          Boolean(item.dimensiones) ||
                          (item.ancho != null && item.alto != null);
                        const textoMedidas =
                          item.dimensiones ??
                          (item.ancho != null && item.alto != null
                            ? `${item.ancho} × ${item.alto} m`
                            : null);
                        return (
                          <li
                            key={item.id ?? idx}
                            className="py-2 first:pt-0 last:pb-0 text-xs text-zinc-700 dark:text-zinc-300"
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
                              <span>
                                {item.cantidad}× {item.servicios?.nombre ?? "Servicio"}
                              </span>
                              {tieneMedidas && (
                                <span className="font-mono text-xs font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
                                  {textoMedidas}
                                </span>
                              )}
                            </div>
                            {item.acabados && (
                              <div className="mt-1 text-zinc-600 dark:text-zinc-300">
                                <span className="font-medium text-zinc-500">Acabado:</span>{" "}
                                {item.acabados}
                              </div>
                            )}
                            {(item.descripcion || item.notas) && (
                              <div className="mt-0.5 text-zinc-500 dark:text-zinc-400 italic">
                                {item.descripcion || item.notas}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* BOTÓN DE ACCIÓN TÁCTIL PRINCIPAL (≤ 2 toques: 1 toque directo para avanzar) */}
                <div className="mt-4 space-y-2 pt-3 border-t border-zinc-100 dark:border-[#24283b]">
                  {pedido.estado === "recibido" && (
                    <button
                      type="button"
                      disabled={cargandoEste}
                      onClick={() => handleAvanzar(pedido)}
                      data-testid={`btn-avanzar-${pedido.numero_orden}`}
                      className={estilos.btnAction}
                    >
                      <Play className="size-4 shrink-0 fill-current" />
                      <span>{cargandoEste ? "Iniciando..." : "Iniciar Producción"}</span>
                    </button>
                  )}

                  {pedido.estado === "en_produccion" && (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        disabled={cargandoEste}
                        onClick={() => handleAvanzar(pedido)}
                        data-testid={`btn-avanzar-${pedido.numero_orden}`}
                        className={estilos.btnAction}
                      >
                        <Printer className="size-4 shrink-0" />
                        <span>{cargandoEste ? "Guardando..." : "Listo para Retiro"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={cargandoEste}
                        onClick={() => handleRetroceder(pedido, "recibido")}
                        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]"
                      >
                        <RotateCcw className="size-3" />
                        Revertir a recibido
                      </button>
                    </div>
                  )}

                  {pedido.estado === "listo" && (
                    <div className="space-y-2">
                      <BotonAvisoWhatsApp
                        telefono={pedido.clientes?.telefono}
                        nombreCliente={pedido.clientes?.nombre ?? "Cliente"}
                        numeroOrden={pedido.numero_orden}
                        totalUsd={pedido.total_usd ?? 0}
                        saldoUsd={pedido.saldo_usd ?? 0}
                        tasaBsPorUsd={pedido.tasa_bs}
                        variante="full"
                      />
                      {(pedido.saldo_usd ?? 0) > 0 ? (
                        <button
                          type="button"
                          disabled={cargandoEste}
                          onClick={() => setPedidoParaCobrar(pedido)}
                          data-testid={`btn-cobrar-entregar-${pedido.numero_orden}`}
                          className={estilos.btnCobrarSaldo ?? estilos.btnAction}
                        >
                          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold">
                            <HandCoins className="size-4 shrink-0 text-amber-300 dark:text-amber-700" />
                            <span>Cobrar Saldo y Entregar</span>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-zinc-300 dark:text-zinc-600">
                            Resta por cobrar: {formatearMonedaUSD(pedido.saldo_usd ?? 0)}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={cargandoEste}
                          onClick={() => handleAvanzar(pedido)}
                          data-testid={`btn-avanzar-${pedido.numero_orden}`}
                          className={estilos.btnAction}
                        >
                          <PackageCheck className="size-4 shrink-0 text-emerald-400 dark:text-emerald-700" />
                          <span>{cargandoEste ? "Guardando..." : "Entregar al Cliente"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={cargandoEste}
                        onClick={() => handleRetroceder(pedido, "en_produccion")}
                        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]"
                      >
                        <RotateCcw className="size-3" />
                        Reabrir a taller (reimpresión)
                      </button>
                    </div>
                  )}

                  {pedido.estado === "entregado" && (
                    <div className="flex h-12 w-full items-center justify-center rounded-xl bg-zinc-100 text-xs font-medium text-zinc-500 dark:bg-[#1f202c] dark:text-zinc-400">
                      Entregado y finalizado
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de cobro de saldo y entrega rápida en taller */}
      {pedidoParaCobrar && (
        <CobrarYEntregarModal
          pedidoId={pedidoParaCobrar.id}
          numeroOrden={pedidoParaCobrar.numero_orden}
          clienteNombre={pedidoParaCobrar.clientes?.nombre ?? "Cliente"}
          saldoUsd={pedidoParaCobrar.saldo_usd ?? 0}
          tasaBs={pedidoParaCobrar.tasa_bs ?? 40.0}
          abierto={true}
          alCerrar={() => setPedidoParaCobrar(null)}
          alCompletar={(id) => {
            setPedidos((prev) =>
              prev.map((p) =>
                p.id === id ? { ...p, estado: "entregado", saldo_usd: 0 } : p,
              ),
            );
          }}
        />
      )}
    </div>
  );
}

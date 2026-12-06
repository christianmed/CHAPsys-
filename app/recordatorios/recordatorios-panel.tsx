"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  MessageCircle,
  Package,
  Printer,
  Search,
  User,
  Wallet,
} from "lucide-react";
import { Fragment, useMemo, useRef, useState } from "react";
import {
  clasificarUmbralAntiguedad,
  generarEnlaceWhatsAppRecordatorio,
  generarMensajeRecordatorioRetiro,
  ordenarPedidosPorAntiguedad,
  type PedidoListoRecordatorio,
} from "@/lib/notificaciones/recordatorios";
import { PageHeader } from "@/components/shell/page-header";
import { Card, KpiCard } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { KpiStrip } from "@/components/ui/kpi-strip";
import {
  formatearMonedaBs,
  formatearMonedaUSD,
  redondearMonedaHalfUp,
} from "@/lib/moneda";

type Props = {
  pedidosIniciales: PedidoListoRecordatorio[];
  rolUsuario?: string;
};

type FiltroUmbral = "todos" | "atencion_48h" | "urgente_72h";

/** Renderiza negritas simples tipo WhatsApp (*texto*) sin usar dangerouslySetInnerHTML. */
function renderizarLineaWhatsApp(linea: string) {
  const segmentos = linea.split(/(\*[^*]+\*)/g);
  return segmentos.map((seg, i) => {
    if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
      return (
        <strong key={i} className="font-semibold text-zinc-900 dark:text-[#f8fafc]">
          {seg.slice(1, -1)}
        </strong>
      );
    }
    return <Fragment key={i}>{seg}</Fragment>;
  });
}

export function RecordatoriosPanel({ pedidosIniciales }: Props) {
  const [filtro, setFiltro] = useState<FiltroUmbral>("todos");
  const [busqueda, setBusqueda] = useState("");
  const scrollListaRef = useRef(0);

  const pedidosOrdenados = useMemo(
    () => ordenarPedidosPorAntiguedad(pedidosIniciales),
    [pedidosIniciales],
  );

  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(
    () => pedidosOrdenados[0]?.id ?? null,
  );
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState(false);

  // Métricas globales
  const totalListos = pedidosOrdenados.length;
  const conteoAtencion = pedidosOrdenados.filter(
    (p) => clasificarUmbralAntiguedad(p.horasTranscurridas) === "atencion_48h",
  ).length;
  const conteoUrgente = pedidosOrdenados.filter(
    (p) => clasificarUmbralAntiguedad(p.horasTranscurridas) === "urgente_72h",
  ).length;
  const saldoTotalRetenidoUsd = pedidosOrdenados.reduce(
    (acc, p) => acc + (p.saldoUsd > 0 ? p.saldoUsd : 0),
    0,
  );

  // Filtrado
  const pedidosFiltrados = useMemo(() => {
    return pedidosOrdenados.filter((p) => {
      const umbral = clasificarUmbralAntiguedad(p.horasTranscurridas);
      if (filtro === "atencion_48h" && umbral !== "atencion_48h") return false;
      if (filtro === "urgente_72h" && umbral !== "urgente_72h") return false;

      if (!busqueda.trim()) return true;
      const term = busqueda.toLowerCase().trim();
      const ordStr = `ord-${String(p.numeroOrden).padStart(4, "0")}`.toLowerCase();
      const numStr = String(p.numeroOrden);
      const cliStr = p.nombreCliente.toLowerCase();

      return ordStr.includes(term) || numStr.includes(term) || cliStr.includes(term);
    });
  }, [pedidosOrdenados, filtro, busqueda]);

  const pedidoActivo = useMemo(() => {
    if (pedidosFiltrados.length === 0) return null;
    return (
      pedidosFiltrados.find((p) => p.id === seleccionadoId) ??
      pedidosFiltrados[0]
    );
  }, [pedidosFiltrados, seleccionadoId]);

  const handleSeleccionar = (id: string) => {
    if (typeof window !== "undefined") {
      scrollListaRef.current = window.scrollY;
    }
    setSeleccionadoId(id);
    setMostrarDetalleMovil(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.scrollTo?.({ top: 0, behavior: "smooth" });
    }
  };

  const handleVolverLista = () => {
    setMostrarDetalleMovil(false);
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        window.scrollTo?.({ top: scrollListaRef.current, behavior: "instant" });
      });
    }
  };

  const umbralActivo = pedidoActivo
    ? clasificarUmbralAntiguedad(pedidoActivo.horasTranscurridas)
    : null;
  const ordenActivoStr = pedidoActivo
    ? `ORD-${String(pedidoActivo.numeroOrden).padStart(4, "0")}`
    : "";
  const diasEsperaActivo = pedidoActivo
    ? Math.floor(pedidoActivo.horasTranscurridas / 24)
    : 0;
  const mensajePreviewActivo = pedidoActivo
    ? generarMensajeRecordatorioRetiro({
        nombreCliente: pedidoActivo.nombreCliente,
        numeroOrden: pedidoActivo.numeroOrden,
        horasTranscurridas: pedidoActivo.horasTranscurridas,
        totalUsd: pedidoActivo.totalUsd,
        saldoUsd: pedidoActivo.saldoUsd,
        tasaBsPorUsd: pedidoActivo.tasaBsPorUsd,
      })
    : "";
  const enlaceRecordatorioActivo = pedidoActivo
    ? generarEnlaceWhatsAppRecordatorio({
        telefono: pedidoActivo.telefono,
        nombreCliente: pedidoActivo.nombreCliente,
        numeroOrden: pedidoActivo.numeroOrden,
        horasTranscurridas: pedidoActivo.horasTranscurridas,
        totalUsd: pedidoActivo.totalUsd,
        saldoUsd: pedidoActivo.saldoUsd,
        tasaBsPorUsd: pedidoActivo.tasaBsPorUsd,
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Cabecera unificada */}
      <PageHeader
        title="Recordatorios (48–72 h)"
        description="Seguimiento a pedidos listos sin retirar para incentivar cobranza y despacho oportuno."
        actions={
          <div className="w-full sm:w-64">
            <Input
              type="search"
              icon={Search}
              enterKeyHint="search"
              aria-label="Buscar orden o cliente en recordatorios"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar orden o cliente..."
              sizeVariant="md"
            />
          </div>
        }
      />

      {/* Tarjetas de Métricas Resumen */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          title="Total Listos"
          value={totalListos}
          subtitle="En espera de retiro"
          icon={Package}
          variant="info"
        />

        <KpiCard
          title="Atención (≥ 48 h)"
          value={conteoAtencion}
          subtitle="Demora de 48 a 71 h"
          icon={AlertTriangle}
          variant="warning"
        />

        <KpiCard
          title="Urgente (≥ 72 h)"
          value={conteoUrgente}
          subtitle="Superan 72 h críticas"
          icon={AlertCircle}
          variant="danger"
        />

        <KpiCard
          title="Saldo Retenido"
          value={formatearMonedaUSD(saldoTotalRetenidoUsd)}
          subtitle="USD pendiente de cobro"
          icon={Wallet}
          variant="success"
        />
      </div>

      {/* Pestañas de Filtros Rápidos */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none min-w-0 max-w-full">
          <Tabs
            variant="segmented"
            size="md"
            items={[
              {
                key: "todos",
                label: "Todos los listos",
                badge: (isActive) => (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white text-zinc-900 border border-zinc-200/90 shadow-2xs dark:bg-[#1f202c] dark:border-[#2f3654] dark:text-[#f8fafc]"
                    }`}
                  >
                    {totalListos}
                  </span>
                ),
              },
              {
                key: "atencion_48h",
                label: "Atención (≥ 48 h)",
                icon: AlertTriangle,
                badge: (isActive) => (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-[#e0af68]"
                    }`}
                  >
                    {conteoAtencion}
                  </span>
                ),
              },
              {
                key: "urgente_72h",
                label: "Urgente (≥ 72 h)",
                icon: AlertCircle,
                badge: (isActive) => (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-[#f7768e]"
                    }`}
                  >
                    {conteoUrgente}
                  </span>
                ),
              },
            ]}
            activeKey={filtro}
            onChange={(key) => setFiltro(key as FiltroUmbral)}
          />
        </div>

        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
          Mostrando {pedidosFiltrados.length} de {totalListos} órdenes listas
        </span>
      </div>

      {/* Vista Master-Detail 5:7 */}
      {pedidosFiltrados.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No hay pedidos en este umbral"
          description={
            busqueda
              ? `No se encontraron coincidencias para "${busqueda}".`
              : "No hay órdenes pendientes de retiro bajo el criterio seleccionado."
          }
          actionLabel={filtro !== "todos" || busqueda ? "Ver todos los listos" : undefined}
          onAction={
            filtro !== "todos" || busqueda
              ? () => {
                  setFiltro("todos");
                  setBusqueda("");
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* PANEL IZQUIERDO (Cola Master 5/12) */}
          <section
            aria-label="Cola de pedidos pendientes de retiro"
            className={`lg:col-span-5 space-y-2.5 ${
              mostrarDetalleMovil ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Cola de Retiro ({pedidosFiltrados.length})
              </p>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Más antiguos primero
              </span>
            </div>

            <div className="space-y-2">
              {pedidosFiltrados.map((pedido) => {
                const umbral = clasificarUmbralAntiguedad(
                  pedido.horasTranscurridas,
                );
                const ordenStr = `ORD-${String(pedido.numeroOrden).padStart(4, "0")}`;
                const diasEspera = Math.floor(pedido.horasTranscurridas / 24);
                const estaSeleccionado = pedidoActivo?.id === pedido.id;

                return (
                  <button
                    key={pedido.id}
                    type="button"
                    data-testid={`recordatorio-item-${pedido.numeroOrden}`}
                    aria-current={estaSeleccionado ? "true" : undefined}
                    onClick={() => handleSeleccionar(pedido.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,box-shadow] duration-150 touch-manipulation active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                      estaSeleccionado
                        ? "border-zinc-900 bg-zinc-50/70 ring-1 ring-zinc-900 shadow-xs dark:border-[#7aa2f7] dark:bg-[#1f202c]/80 dark:ring-[#7aa2f7]/50"
                        : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654] dark:hover:bg-[#1f202c]/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-mono text-sm font-bold text-zinc-900 dark:text-[#f8fafc] tabular-nums">
                          {ordenStr}
                        </span>
                        {umbral === "urgente_72h" && (
                          <Badge variant="danger" size="sm" icon={AlertCircle}>
                            {diasEspera}d ({pedido.horasTranscurridas}h)
                          </Badge>
                        )}
                        {umbral === "atencion_48h" && (
                          <Badge variant="warning" size="sm" icon={AlertTriangle}>
                            {pedido.horasTranscurridas}h
                          </Badge>
                        )}
                        {umbral === "reciente" && (
                          <Badge variant="neutral" size="sm" icon={Clock}>
                            {pedido.horasTranscurridas}h
                          </Badge>
                        )}
                      </div>

                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-zinc-400 dark:text-zinc-500 mt-0.5"
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-zinc-700 dark:text-zinc-300">
                        {pedido.nombreCliente}
                      </span>
                      {pedido.saldoUsd <= 0.009 ? (
                        <span className="shrink-0 font-semibold text-emerald-700 dark:text-[#9ece6a]">
                          Pagado
                        </span>
                      ) : (
                        <span className="shrink-0 font-mono font-bold tabular-nums text-rose-600 dark:text-[#f7768e]">
                          Resta {formatearMonedaUSD(pedido.saldoUsd)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PANEL DERECHO (Inspector 7/12 con Vista Previa WhatsApp) */}
          <section
            aria-label="Detalle del recordatorio seleccionado"
            className={`lg:col-span-7 lg:sticky lg:top-24 ${
              mostrarDetalleMovil ? "block" : "hidden lg:block"
            }`}
          >
            {/* Botón retorno móvil */}
            <div className="mb-3 lg:hidden">
              <button
                type="button"
                onClick={handleVolverLista}
                aria-label="Volver a lista de recordatorios"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition active:scale-[0.97] dark:border-[#24283b] dark:bg-[#1a1b26] dark:text-zinc-200"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                <span>Volver a lista de recordatorios</span>
              </button>
            </div>

            {pedidoActivo ? (
              <Card className="p-5 sm:p-6 space-y-5">
                {/* Encabezado */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-[#24283b]">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-mono text-xl font-bold tracking-tight text-zinc-900 dark:text-[#f8fafc] tabular-nums">
                        #{ordenActivoStr}
                      </h2>
                      {umbralActivo === "urgente_72h" && (
                        <Badge variant="danger" icon={AlertCircle}>
                          URGENTE: {pedidoActivo.horasTranscurridas} h ({diasEsperaActivo} d)
                        </Badge>
                      )}
                      {umbralActivo === "atencion_48h" && (
                        <Badge variant="warning" icon={AlertTriangle}>
                          ATENCIÓN: {pedidoActivo.horasTranscurridas} h
                        </Badge>
                      )}
                      {umbralActivo === "reciente" && (
                        <Badge variant="neutral" icon={Clock}>
                          Listo hace {pedidoActivo.horasTranscurridas} h
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                        <User aria-hidden="true" className="size-3.5 text-zinc-400" />
                        {pedidoActivo.nombreCliente}
                      </span>
                      {pedidoActivo.telefono ? (
                        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {pedidoActivo.telefono}
                        </span>
                      ) : (
                        <span className="text-xs italic text-zinc-400">
                          Sin teléfono registrado
                        </span>
                      )}
                    </div>
                  </div>

                  <Button
                    href={`/comanda/${pedidoActivo.id}?volver=/recordatorios`}
                    variant="outline"
                    size="sm"
                    icon={Printer}
                  >
                    Comanda
                  </Button>
                </div>

                {/* Franja KPI plana */}
                <KpiStrip
                  columns={3}
                  items={[
                    {
                      title: "Espera en Almacén",
                      value: `${pedidoActivo.horasTranscurridas} h`,
                      subtitle:
                        diasEsperaActivo >= 1
                          ? `Aprox. ${diasEsperaActivo} ${diasEsperaActivo === 1 ? "día" : "días"}`
                          : "Menos de 24 h",
                      icon: Clock,
                      variant:
                        umbralActivo === "urgente_72h"
                          ? "danger"
                          : umbralActivo === "atencion_48h"
                            ? "warning"
                            : "default",
                    },
                    {
                      title: "Total Orden",
                      value: formatearMonedaUSD(pedidoActivo.totalUsd),
                      subtitle: pedidoActivo.tasaBsPorUsd
                        ? formatearMonedaBs(
                            redondearMonedaHalfUp(
                              pedidoActivo.totalUsd * pedidoActivo.tasaBsPorUsd,
                            ),
                          )
                        : undefined,
                      icon: DollarSign,
                    },
                    {
                      title: "Saldo Pendiente",
                      value:
                        pedidoActivo.saldoUsd <= 0.009
                          ? "Pagado"
                          : formatearMonedaUSD(pedidoActivo.saldoUsd),
                      subtitle:
                        pedidoActivo.saldoUsd <= 0.009
                          ? "100% cancelado"
                          : pedidoActivo.tasaBsPorUsd
                            ? formatearMonedaBs(
                                redondearMonedaHalfUp(
                                  pedidoActivo.saldoUsd *
                                    pedidoActivo.tasaBsPorUsd,
                                ),
                              )
                            : undefined,
                      icon:
                        pedidoActivo.saldoUsd <= 0.009 ? CheckCircle2 : Wallet,
                      variant:
                        pedidoActivo.saldoUsd <= 0.009 ? "success" : "danger",
                    },
                  ]}
                />

                {/* Piezas almacenadas listas para retiro */}
                {pedidoActivo.items && pedidoActivo.items.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Material en Almacén ({pedidoActivo.items.length})
                    </p>
                    <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-zinc-50/50 dark:divide-[#24283b] dark:border-[#24283b] dark:bg-[#16161e]">
                      {pedidoActivo.items.map((item, idx) => (
                        <li
                          key={`${item.servicioNombre}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-zinc-900 dark:text-[#f8fafc]">
                              {item.cantidad}×
                            </span>{" "}
                            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                              {item.servicioNombre}
                            </span>
                            {item.acabados ? (
                              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                {item.acabados}
                              </p>
                            ) : null}
                          </div>
                          {item.dimensiones ? (
                            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                              {item.dimensiones}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Vista previa del mensaje de WhatsApp */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Vista Previa del Recordatorio WhatsApp
                    </p>
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                      Listo para 1 clic
                    </span>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 text-xs leading-relaxed text-zinc-700 whitespace-pre-wrap dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-300">
                    {mensajePreviewActivo.split("\n").map((linea, idx) => (
                      <div key={idx} className={linea === "" ? "h-2.5" : undefined}>
                        {renderizarLineaWhatsApp(linea)}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Acciones principales */}
                <div className="flex flex-col-reverse gap-2.5 border-t border-zinc-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#24283b]">
                  <Button
                    href={`/pedidos?q=${pedidoActivo.numeroOrden}`}
                    variant="outline"
                    size="md"
                    icon={ExternalLink}
                  >
                    Abrir en Pedidos
                  </Button>

                  {enlaceRecordatorioActivo ? (
                    <Button
                      href={enlaceRecordatorioActivo}
                      variant="primary"
                      size="md"
                      icon={MessageCircle}
                      data-testid={`btn-recordatorio-${pedidoActivo.numeroOrden}`}
                    >
                      Enviar Recordatorio
                    </Button>
                  ) : (
                    <span className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 px-4 text-xs font-medium text-zinc-500 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-400">
                      Sin teléfono registrado
                    </span>
                  )}
                </div>
              </Card>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

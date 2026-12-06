"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  MessageCircle,
  Printer,
  Search,
  TrendingDown,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useRef, useState } from "react";
import {
  filtrarYOrdenarCuentas,
  formatearMonedaBs,
  formatearMonedaUSD,
  generarMensajeCobranza,
  type CuentaPorCobrar,
  type ResumenCuentasPorCobrar,
  type TramoAntiguedad,
} from "@/lib/cobranzas/cuentas-por-cobrar";
import { PageHeader } from "@/components/shell/page-header";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import {
  CustomSelect,
  type CustomSelectOption,
} from "@/components/ui/custom-select";
import {
  SegmentedProgressBar,
  PROGRESS_VARIANT_STYLES,
  type ProgressVariant,
} from "@/components/ui/progress-bar";
import { Card, KpiCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { RegistrarAbonoModal } from "@/app/pedidos/registrar-abono-modal";

type CriterioOrdenCuentas =
  | "mayor_saldo"
  | "mas_antiguo"
  | "mas_reciente"
  | "cliente";

const OPCIONES_ORDEN_CUENTAS: CustomSelectOption<CriterioOrdenCuentas>[] = [
  { value: "mayor_saldo", label: "Mayor saldo pendiente" },
  { value: "mas_antiguo", label: "Más antiguos primero" },
  { value: "mas_reciente", label: "Más recientes primero" },
  { value: "cliente", label: "Cliente (A - Z)" },
];

type Props = {
  cuentasIniciales: CuentaPorCobrar[];
  resumenInicial: ResumenCuentasPorCobrar;
};

const NOMBRES_TRAMOS: Record<
  TramoAntiguedad,
  {
    titulo: string;
    descripcion: string;
    variant: ProgressVariant;
    color: string;
  }
> = {
  "0_a_7": {
    titulo: "0 a 7 días",
    descripcion: "Corriente / Reciente",
    variant: "info",
    color: PROGRESS_VARIANT_STYLES.info.bar,
  },
  "8_a_15": {
    titulo: "8 a 15 días",
    descripcion: "Vencimiento moderado",
    variant: "warning",
    color: PROGRESS_VARIANT_STYLES.warning.bar,
  },
  "16_a_30": {
    titulo: "16 a 30 días",
    descripcion: "Alerta de cobranza",
    variant: "orange",
    color: PROGRESS_VARIANT_STYLES.orange.bar,
  },
  mas_de_30: {
    titulo: "Más de 30 días",
    descripcion: "Crítico / Moroso",
    variant: "danger",
    color: PROGRESS_VARIANT_STYLES.danger.bar,
  },
};

const ETIQUETAS_ESTADO_PEDIDO: Record<string, string> = {
  recibido: "Recibido",
  en_produccion: "En Producción",
  listo: "Listo para Retiro",
  entregado: "Entregado",
};

function formatoFechaCorta(iso: string): string {
  try {
    return formatearFechaHoraCaracas(iso, false);
  } catch {
    return "";
  }
}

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

export function CuentasCobrarView({ cuentasIniciales, resumenInicial }: Props) {
  const router = useRouter();
  const [tramoSeleccionado, setTramoSeleccionado] = useState<
    "todos" | TramoAntiguedad
  >("todos");
  const [busqueda, setBusqueda] = useState("");
  const [ordenarPor, setOrdenarPor] =
    useState<CriterioOrdenCuentas>("mayor_saldo");
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(
    () => cuentasIniciales[0]?.pedido_id ?? null,
  );
  const [mostrarDetalleMovil, setMostrarDetalleMovil] = useState(false);
  const scrollListaRef = useRef(0);

  const cuentasFiltradas = useMemo(() => {
    return filtrarYOrdenarCuentas(cuentasIniciales, {
      tramo: tramoSeleccionado,
      busqueda,
      ordenarPor,
    });
  }, [cuentasIniciales, tramoSeleccionado, busqueda, ordenarPor]);

  const cuentaActiva = useMemo(() => {
    if (cuentasFiltradas.length === 0) return null;
    return (
      cuentasFiltradas.find((c) => c.pedido_id === seleccionadaId) ??
      cuentasFiltradas[0]
    );
  }, [cuentasFiltradas, seleccionadaId]);

  const handleSeleccionar = (pedidoId: string) => {
    if (typeof window !== "undefined") {
      scrollListaRef.current = window.scrollY;
    }
    setSeleccionadaId(pedidoId);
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

  const cobranzaActiva = cuentaActiva
    ? generarMensajeCobranza({
        cliente_nombre: cuentaActiva.cliente_nombre,
        cliente_telefono: cuentaActiva.cliente_telefono,
        numero_orden: cuentaActiva.numero_orden,
        saldo_usd: cuentaActiva.saldo_usd,
        saldo_bs: cuentaActiva.saldo_bs,
        dias_antiguedad: cuentaActiva.dias_antiguedad,
      })
    : null;

  const metaActiva = cuentaActiva ? NOMBRES_TRAMOS[cuentaActiva.tramo] : null;
  const pedidoHrefActivo = cuentaActiva
    ? `/pedidos?q=${encodeURIComponent(cuentaActiva.numero_orden)}`
    : "/pedidos";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cuentas por Cobrar"
        description="Control de saldos pendientes de clientes, tramos de vencimiento y cobranza directa."
        actions={
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
            <Button href="/recordatorios" variant="outline" size="md">
              Recordatorios
            </Button>
            <Button href="/pedidos" variant="outline" size="md">
              Ver Pedidos
            </Button>
          </div>
        }
      />

      {/* Tarjetas KPI de resumen */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          title="Total por Cobrar (USD)"
          value={formatearMonedaUSD(resumenInicial.total_por_cobrar_usd)}
          subtitle={`En ${resumenInicial.total_pedidos_con_deuda} ${resumenInicial.total_pedidos_con_deuda === 1 ? "orden activa" : "órdenes activas"}`}
          icon={Wallet}
          variant="danger"
        />

        <KpiCard
          title="Equivalente en Bolívares"
          value={formatearMonedaBs(resumenInicial.total_por_cobrar_bs)}
          subtitle="A tasa referencial de cada pedido"
          icon={TrendingDown}
        />

        <KpiCard
          title="Clientes con Saldo"
          value={resumenInicial.total_clientes_deudores}
          subtitle="Clientes únicos con saldo abierto"
          icon={Users}
        />

        <KpiCard
          title="Cartera Morosa (> 30 días)"
          value={formatearMonedaUSD(resumenInicial.tramos.mas_de_30.monto_usd)}
          subtitle={`${resumenInicial.tramos.mas_de_30.porcentaje_del_total}% del total (${resumenInicial.tramos.mas_de_30.cantidad} pedidos)`}
          icon={AlertTriangle}
          variant="warning"
        />
      </div>

      {/* Filtro Único de Antigüedad (Aging) — elimina la barra de tabs duplicada */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
              Antigüedad de la Cartera por Cobrar (Aging)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Pulsa un tramo para filtrar la cartera o vuelve a pulsarlo para mostrar todos.
            </p>
          </div>

          {tramoSeleccionado !== "todos" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTramoSeleccionado("todos")}
            >
              Mostrar todos ({resumenInicial.total_pedidos_con_deuda})
            </Button>
          ) : null}
        </div>

        <SegmentedProgressBar
          className="mt-3"
          size="md"
          segments={(
            ["0_a_7", "8_a_15", "16_a_30", "mas_de_30"] as TramoAntiguedad[]
          ).map((t) => {
            const tramoInfo = resumenInicial.tramos[t];
            return {
              key: t,
              value: tramoInfo.porcentaje_del_total,
              variant: NOMBRES_TRAMOS[t].variant,
              title: `${NOMBRES_TRAMOS[t].titulo}: ${formatearMonedaUSD(tramoInfo.monto_usd)} (${tramoInfo.porcentaje_del_total}%)`,
            };
          })}
        />

        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {(
            ["0_a_7", "8_a_15", "16_a_30", "mas_de_30"] as TramoAntiguedad[]
          ).map((t) => {
            const tramoData = resumenInicial.tramos[t];
            const meta = NOMBRES_TRAMOS[t];
            const estaActivo = tramoSeleccionado === t;

            return (
              <button
                key={t}
                type="button"
                aria-pressed={estaActivo}
                onClick={() => setTramoSeleccionado(estaActivo ? "todos" : t)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-[transform,background-color,border-color,box-shadow] duration-150 touch-manipulation active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                  estaActivo
                    ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900 dark:border-[#7aa2f7] dark:bg-[#1f202c] dark:ring-[#7aa2f7]/50"
                    : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#24283b] dark:bg-[#16161e] dark:hover:border-[#2f3654]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 rounded-full ${meta.color}`}
                    />
                    <span className="truncate text-xs font-bold text-zinc-900 dark:text-white">
                      {meta.titulo}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
                    {tramoData.cantidad}
                  </span>
                </div>
                <div className="mt-2">
                  <p className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">
                    {formatearMonedaUSD(tramoData.monto_usd)}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                    {tramoData.porcentaje_del_total}% del saldo total
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Barra compacta de búsqueda y ordenamiento */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          <div className="w-full sm:max-w-sm min-w-0">
            <Input
              type="search"
              icon={Search}
              enterKeyHint="search"
              aria-label="Buscar cliente, orden o teléfono en cuentas por cobrar"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar cliente, orden o teléfono..."
              sizeVariant="md"
            />
          </div>

          <CustomSelect<CriterioOrdenCuentas>
            value={ordenarPor}
            onChange={(val) => setOrdenarPor(val)}
            options={OPCIONES_ORDEN_CUENTAS}
            aria-label="Ordenar cartera por"
            variant="header"
            size="sm"
            className="w-full sm:w-auto min-w-0 sm:min-w-[210px]"
          />
        </div>

        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
          Mostrando {cuentasFiltradas.length} de {cuentasIniciales.length} cuentas
        </span>
      </div>

      {/* Vista Master-Detail 5:7 */}
      {cuentasFiltradas.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Sin saldos pendientes en este criterio"
          description="No se encontraron órdenes con deuda para el filtro o búsqueda seleccionados."
          actionLabel={
            tramoSeleccionado !== "todos" || busqueda
              ? "Restablecer filtros"
              : undefined
          }
          onAction={
            tramoSeleccionado !== "todos" || busqueda
              ? () => {
                  setTramoSeleccionado("todos");
                  setBusqueda("");
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* PANEL IZQUIERDO (Master 5/12) */}
          <section
            aria-label="Lista de saldos por cobrar"
            className={`lg:col-span-5 space-y-2.5 ${
              mostrarDetalleMovil ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Detalle de Saldos ({cuentasFiltradas.length})
              </p>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Toca para cobrar o abonar
              </span>
            </div>

            <div className="space-y-2">
              {cuentasFiltradas.map((cuenta) => {
                const meta = NOMBRES_TRAMOS[cuenta.tramo];
                const estaSeleccionada =
                  cuentaActiva?.pedido_id === cuenta.pedido_id;

                return (
                  <button
                    key={cuenta.pedido_id}
                    type="button"
                    aria-current={estaSeleccionada ? "true" : undefined}
                    onClick={() => handleSeleccionar(cuenta.pedido_id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,box-shadow] duration-150 touch-manipulation active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                      estaSeleccionada
                        ? "border-zinc-900 bg-zinc-50/70 ring-1 ring-zinc-900 shadow-xs dark:border-[#7aa2f7] dark:bg-[#1f202c]/80 dark:ring-[#7aa2f7]/50"
                        : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50 dark:border-[#24283b] dark:bg-[#1a1b26] dark:hover:border-[#2f3654] dark:hover:bg-[#1f202c]/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-zinc-900 dark:text-[#f8fafc] tabular-nums">
                            #{cuenta.numero_orden}
                          </span>
                          <Badge variant={meta.variant} icon={Clock} size="sm">
                            {cuenta.dias_antiguedad === 0
                              ? "Hoy"
                              : `${cuenta.dias_antiguedad}d`}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                          {cuenta.cliente_nombre}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <p className="font-mono text-sm font-extrabold tabular-nums text-rose-600 dark:text-[#f7768e]">
                            {formatearMonedaUSD(cuenta.saldo_usd)}
                          </p>
                          <p className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                            {formatearMonedaBs(cuenta.saldo_bs)}
                          </p>
                        </div>
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 text-zinc-400 dark:text-zinc-500"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PANEL DERECHO (Inspector de Cobranza 7/12) */}
          <section
            aria-label="Inspector de cuenta por cobrar seleccionada"
            className={`lg:col-span-7 lg:sticky lg:top-24 ${
              mostrarDetalleMovil ? "block" : "hidden lg:block"
            }`}
          >
            {/* Botón retorno móvil */}
            <div className="mb-3 lg:hidden">
              <button
                type="button"
                onClick={handleVolverLista}
                aria-label="Volver a lista de cuentas por cobrar"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition active:scale-[0.97] dark:border-[#24283b] dark:bg-[#1a1b26] dark:text-zinc-200"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                <span>Volver a cuentas por cobrar</span>
              </button>
            </div>

            {cuentaActiva && metaActiva && cobranzaActiva ? (
              <Card className="p-5 sm:p-6 space-y-5">
                {/* Encabezado */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-[#24283b]">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-mono text-xl font-bold tracking-tight text-zinc-900 dark:text-[#f8fafc] tabular-nums">
                        #{cuentaActiva.numero_orden}
                      </h2>
                      <Badge variant={metaActiva.variant} icon={Clock}>
                        {cuentaActiva.dias_antiguedad === 0
                          ? "Emitida hoy"
                          : `${cuentaActiva.dias_antiguedad} ${cuentaActiva.dias_antiguedad === 1 ? "día" : "días"} · ${metaActiva.titulo}`}
                      </Badge>
                      <Badge variant="neutral" size="sm">
                        {ETIQUETAS_ESTADO_PEDIDO[cuentaActiva.estado] ??
                          cuentaActiva.estado.replace(/_/g, " ")}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                        <User aria-hidden="true" className="size-3.5 text-zinc-400" />
                        {cuentaActiva.cliente_nombre}
                      </span>
                      {cuentaActiva.cliente_telefono ? (
                        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {cuentaActiva.cliente_telefono}
                        </span>
                      ) : (
                        <span className="text-xs italic text-zinc-400">
                          Sin teléfono registrado
                        </span>
                      )}
                      <span className="text-xs text-zinc-400 dark:text-zinc-500">
                        Ingresado: {formatoFechaCorta(cuentaActiva.creado_en)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      href={`/comanda/${cuentaActiva.pedido_id}?volver=/cuentas-por-cobrar`}
                      variant="outline"
                      size="sm"
                      icon={Printer}
                    >
                      Comanda
                    </Button>
                    <Button
                      href={pedidoHrefActivo}
                      variant="outline"
                      size="sm"
                      icon={ExternalLink}
                    >
                      Ver Orden
                    </Button>
                  </div>
                </div>

                {/* Franja KPI plana (Total, Abonado, Saldo) */}
                <KpiStrip
                  columns={3}
                  items={[
                    {
                      title: "Total Orden",
                      value: formatearMonedaUSD(cuentaActiva.total_usd),
                      subtitle: `Tasa ref. Bs. ${cuentaActiva.tasa_valor.toFixed(2)}`,
                      icon: DollarSign,
                    },
                    {
                      title: "Abonado",
                      value: formatearMonedaUSD(cuentaActiva.total_pagado_usd),
                      subtitle: `${Math.min(100, Math.round((cuentaActiva.total_pagado_usd / Math.max(cuentaActiva.total_usd, 0.01)) * 100))}% cubierto`,
                      variant: "success",
                    },
                    {
                      title: "Saldo Pendiente",
                      value: formatearMonedaUSD(cuentaActiva.saldo_usd),
                      subtitle: formatearMonedaBs(cuentaActiva.saldo_bs),
                      icon: Wallet,
                      variant: "danger",
                    },
                  ]}
                />

                {/* Vista previa del mensaje de cobranza formal */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Mensaje Formal de Cobranza WhatsApp
                    </p>
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                      Generado con saldo actual
                    </span>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 text-xs leading-relaxed text-zinc-700 whitespace-pre-wrap dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-300">
                    {cobranzaActiva.mensaje.split("\n").map((linea, idx) => (
                      <div key={idx} className={linea === "" ? "h-2.5" : undefined}>
                        {renderizarLineaWhatsApp(linea)}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Acciones de cobranza directa */}
                <div className="flex flex-col-reverse gap-2.5 border-t border-zinc-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#24283b]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      href={`/clientes?id=${encodeURIComponent(cuentaActiva.cliente_id)}`}
                      variant="ghost"
                      size="sm"
                      icon={User}
                    >
                      Ver Cliente
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {cobranzaActiva.enlaceWhatsApp ? (
                      <Button
                        href={cobranzaActiva.enlaceWhatsApp}
                        variant="outline"
                        size="md"
                        icon={MessageCircle}
                      >
                        Cobrar por WhatsApp
                      </Button>
                    ) : (
                      <span className="inline-flex h-10 items-center rounded-xl border border-zinc-200 bg-zinc-100 px-3.5 text-xs text-zinc-400 dark:border-[#24283b] dark:bg-[#1f202c]">
                        Sin teléfono
                      </span>
                    )}

                    <RegistrarAbonoModal
                      key={`${cuentaActiva.pedido_id}-${cuentaActiva.saldo_usd}`}
                      pedidoId={cuentaActiva.pedido_id}
                      numeroOrden={cuentaActiva.numero_orden}
                      saldoUsd={cuentaActiva.saldo_usd}
                      tasaBsPorUsd={cuentaActiva.tasa_valor}
                      buttonLabel="Registrar Abono"
                      buttonVariant="primary"
                      buttonSize="md"
                      onSuccess={() => router.refresh()}
                    />
                  </div>
                </div>
              </Card>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

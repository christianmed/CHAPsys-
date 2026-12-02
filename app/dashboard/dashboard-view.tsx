"use client";

import {
  Banknote,
  BarChart3,
  CreditCard,
  DollarSign,
  Download,
  ExternalLink,
  Layers,
  Printer,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  calcularConsolidadoIngresos,
  type PagoMétrica,
  type PresetFecha,
} from "@/lib/dashboard/ingresos";

import { PageHeader } from "@/components/shell/page-header";
import { formatearFechaHoraCaracas } from "@/lib/fechas";
import { Card, KpiCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";

type Props = {
  pagos: PagoMétrica[];
  presetInicial: PresetFecha;
  desdeInicial?: string;
  hastaInicial?: string;
};

function formatoFecha(iso: string): string {
  try {
    return formatearFechaHoraCaracas(iso);
  } catch {
    return "";
  }
}

export function DashboardView({
  pagos,
  presetInicial,
  desdeInicial,
  hastaInicial,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [preset, setPreset] = useState<PresetFecha>(presetInicial);
  const [fechaDesde, setFechaDesde] = useState(desdeInicial ?? "");
  const [fechaHasta, setFechaHasta] = useState(hastaInicial ?? "");

  // Calcular consolidado con los pagos actuales
  const consolidado = calcularConsolidadoIngresos(pagos);

  const aplicarFiltroPreset = (nuevoPreset: PresetFecha) => {
    setPreset(nuevoPreset);
    const params = new URLSearchParams(searchParams.toString());
    params.set("preset", nuevoPreset);
    params.delete("desde");
    params.delete("hasta");
    router.push(`/dashboard?${params.toString()}`);
  };

  const aplicarRangoPersonalizado = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    params.set("preset", "personalizado");
    if (fechaDesde) params.set("desde", `${fechaDesde}T00:00:00Z`);
    if (fechaHasta) params.set("hasta", `${fechaHasta}T23:59:59Z`);
    router.push(`/dashboard?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera unificada */}
      <PageHeader
        title="Dashboard Gerencial de Ingresos"
        description="Consolidación de ingresos reales recaudados en USD y Bolívares."
        actions={
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center">
            <Button
              href="/tasas"
              variant="outline"
              size="md"
              icon={Banknote}
            >
              Tasa del Día
            </Button>

            <Button
              href="/dashboard/rotacion"
              variant="outline"
              size="md"
              icon={BarChart3}
            >
              Rotación
            </Button>

            <Button
              href="/cuentas-por-cobrar"
              variant="outline"
              size="md"
              icon={Wallet}
            >
              Cuentas por Cobrar
            </Button>

            <Button
              href="/pedidos"
              variant="outline"
              size="md"
              icon={Receipt}
            >
              Ver Pedidos
            </Button>
          </div>
        }
      />

      {/* Barra de Filtros de Período */}
      <Card className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 min-w-0 max-w-full">
        {/* Presets de período con conmutador segmentado canónico */}
        <div className="flex items-center gap-2.5 overflow-x-auto py-1 scrollbar-none min-w-0 max-w-full">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 shrink-0">
            Período:
          </span>
          <Tabs
            variant="segmented"
            size="md"
            activeKey={preset}
            onChange={(key) => aplicarFiltroPreset(key as PresetFecha)}
            items={[
              { key: "hoy", label: "Hoy" },
              { key: "esta_semana", label: "Esta semana" },
              { key: "este_mes", label: "Este mes" },
              { key: "todo", label: "Todo el histórico" },
            ]}
          />
        </div>

        {/* Rango de fechas manual */}
        <form
          onSubmit={aplicarRangoPersonalizado}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto min-w-0"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto min-w-0">
            <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
              <span className="text-xs font-medium text-zinc-500 sm:hidden w-12 shrink-0">Desde:</span>
              <input
                type="date"
                aria-label="Fecha inicial"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="h-9 w-full sm:w-36 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-800 focus:border-[#7aa2f7] focus:outline-none dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] dark:focus:border-[#7aa2f7] min-w-0"
              />
            </div>
            <span className="hidden sm:inline text-xs text-zinc-400 text-center">hasta</span>
            <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
              <span className="text-xs font-medium text-zinc-500 sm:hidden w-12 shrink-0">Hasta:</span>
              <input
                type="date"
                aria-label="Fecha final"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="h-9 w-full sm:w-36 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-800 focus:border-[#7aa2f7] focus:outline-none dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] dark:focus:border-[#7aa2f7] min-w-0"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex h-9 w-full sm:w-auto items-center justify-center rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800 touch-manipulation active:scale-[0.97] dark:bg-[#f8fafc] dark:text-[#16161e] dark:hover:bg-zinc-200 shrink-0"
          >
            Filtrar
          </button>
        </form>
      </Card>

      {/* Botones de Exportación de Reportes (RF-17) */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Exportar reporte del período:
          </span>
          <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-800 dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc]">
            {({
              hoy: "Hoy",
              esta_semana: "Esta semana",
              este_mes: "Este mes",
              todo: "Todo el histórico",
              personalizado: "Personalizado",
            } as Record<string, string>)[preset] ?? preset}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center min-w-0">
          <a
            href={`/api/reportes/exportar?periodo=${preset}${fechaDesde ? `&desde=${fechaDesde}T00:00:00Z` : ""}${fechaHasta ? `&hasta=${fechaHasta}T23:59:59Z` : ""}`}
            download
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 touch-manipulation active:scale-[0.97] dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-zinc-200 dark:hover:bg-[#252b42] dark:hover:text-[#f8fafc] truncate"
          >
            <Download className="size-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
            <span className="truncate">Descargar CSV</span>
          </a>

          <Link
            href={`/reportes/imprimir?periodo=${preset}${fechaDesde ? `&desde=${fechaDesde}T00:00:00Z` : ""}${fechaHasta ? `&hasta=${fechaHasta}T23:59:59Z` : ""}`}
            target="_blank"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 touch-manipulation active:scale-[0.97] dark:bg-[#f8fafc] dark:text-[#16161e] dark:hover:bg-zinc-200 truncate"
          >
            <Printer className="size-3.5 shrink-0" />
            <span className="truncate">Imprimir / PDF</span>
          </Link>
        </div>
      </Card>

      {/* Tarjetas de Métricas Financieras Consolidadas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Consolidado */}
        <KpiCard
          title="Total Consolidado"
          value={`$${consolidado.totalEquivalenteUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="USD equivalente (USD + Bs a tasa)"
          icon={TrendingUp}
          variant="success"
        />

        {/* Ingresos en USD */}
        <KpiCard
          title="Recaudado en USD"
          value={`$${consolidado.totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${consolidado.conteoPagosUsd} cobros en efectivo / Zelle`}
          icon={DollarSign}
          variant="info"
        />

        {/* Ingresos en Bolívares */}
        <KpiCard
          title="Recaudado en Bs."
          value={`Bs. ${consolidado.totalBs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${consolidado.conteoPagosBs} cobros en Pago Móvil / Punto`}
          icon={CreditCard}
          variant="info"
        />

        {/* Transacciones */}
        <KpiCard
          title="Total Cobros"
          value={consolidado.totalPagosCount}
          subtitle="operaciones registradas en el período"
          icon={Layers}
        />
      </div>

      {/* Tabla de Detalle de Pagos */}
      <Card className="overflow-hidden">
        <div className="border-b border-zinc-200 p-4 dark:border-[#24283b]">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Detalle de Pagos y Abonos Registrados ({pagos.length})
          </h2>
        </div>

        {pagos.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No se registraron cobros durante este período.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Fecha y Hora</th>
                  <th className="py-3 px-4 font-semibold">Orden</th>
                  <th className="py-3 px-4 font-semibold">Cliente</th>
                  <th className="py-3 px-4 font-semibold">Monto Cobrado</th>
                  <th className="py-3 px-4 font-semibold">Referencia</th>
                  <th className="py-3 px-4 font-semibold text-right">Equivalente USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-[#24283b]">
                {pagos.map((pago) => {
                  const esUsd = pago.moneda === "USD";
                  const tasa = Number(pago.tasaValor) || 40.0;
                  const equivUsd = esUsd ? pago.monto : (tasa > 0 ? pago.monto / tasa : 0);

                  return (
                    <tr
                      key={pago.id}
                      className="transition-colors hover:bg-zinc-50 dark:hover:bg-[#1f202c]/50"
                    >
                      <td className="py-3 px-4 text-zinc-500 whitespace-nowrap">
                        {formatoFecha(pago.creadoEn)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                        {pago.numeroOrden ? (
                          <Link
                            href={`/comanda/${pago.pedidoId}?volver=/dashboard`}
                            target="_blank"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            ORD-{String(pago.numeroOrden).padStart(4, "0")}
                            <ExternalLink className="size-3 text-zinc-400" />
                          </Link>
                        ) : (
                          "S/N"
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-zinc-800 dark:text-zinc-200">
                        {pago.clienteNombre ?? "Cliente"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            esUsd
                              ? "text-emerald-700 dark:text-[#9ece6a]"
                              : "text-[#3b5998] dark:text-[#7aa2f7]"
                          }`}
                        >
                          {esUsd ? "$" : "Bs. "}
                          {pago.monto.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {pago.moneda}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-500 font-mono">
                        {pago.referencia || "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        ${equivUsd.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

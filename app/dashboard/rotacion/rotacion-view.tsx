"use client";

import {
  AlertCircle,
  DollarSign,
  Flame,
  Layers,
  Package,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  type CriterioOrdenRotacion,
  type MetricaServicioRotacion,
  type ResumenRotacionServicios,
} from "@/lib/dashboard/rotacion-servicios";
import { type PresetFecha } from "@/lib/dashboard/ingresos";
import { PageHeader } from "@/components/shell/page-header";
import {
  CustomSelect,
  type CustomSelectOption,
} from "@/components/ui/custom-select";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Card, KpiCard } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";

type Props = {
  metricasIniciales: MetricaServicioRotacion[];
  resumenInicial: ResumenRotacionServicios;
  presetInicial: PresetFecha | "personalizado";
  criterioInicial: CriterioOrdenRotacion;
  desdeInicial?: string;
  hastaInicial?: string;
};

const OPCIONES_CRITERIO: CustomSelectOption<CriterioOrdenRotacion>[] = [
  { value: "mayor_ingreso", label: "Mayor facturación ($)" },
  { value: "mayor_demanda", label: "Mayor demanda (piezas)" },
  { value: "menor_demanda", label: "Menor demanda (rotación baja)" },
  { value: "nombre", label: "Nombre (A - Z)" },
];

function formatearUSD(monto: number): string {
  return `$${monto.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function RotacionServiciosView({
  metricasIniciales,
  resumenInicial,
  presetInicial,
  criterioInicial,
  desdeInicial,
  hastaInicial,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [preset, setPreset] = useState<PresetFecha | "personalizado">(presetInicial);
  const [criterio, setCriterio] = useState<CriterioOrdenRotacion>(criterioInicial);
  const [fechaDesde, setFechaDesde] = useState(desdeInicial ?? "");
  const [fechaHasta, setFechaHasta] = useState(hastaInicial ?? "");

  const aplicarFiltroPreset = (nuevoPreset: PresetFecha) => {
    setPreset(nuevoPreset);
    const params = new URLSearchParams(searchParams.toString());
    params.set("preset", nuevoPreset);
    params.delete("desde");
    params.delete("hasta");
    router.push(`/dashboard/rotacion?${params.toString()}`);
  };

  const aplicarFiltroPersonalizado = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    params.set("preset", "personalizado");
    if (fechaDesde) params.set("desde", `${fechaDesde}T00:00:00Z`);
    if (fechaHasta) params.set("hasta", `${fechaHasta}T23:59:59Z`);
    router.push(`/dashboard/rotacion?${params.toString()}`);
  };

  const cambiarOrden = (nuevoCriterio: CriterioOrdenRotacion) => {
    setCriterio(nuevoCriterio);
    const params = new URLSearchParams(searchParams.toString());
    params.set("orden", nuevoCriterio);
    router.push(`/dashboard/rotacion?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rotación y Demanda por Servicio"
        description="Análisis de los productos y servicios con mayor y menor demanda, volumen producido y facturación."
        actions={
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
            <Button
              href="/dashboard"
              variant="outline"
              size="md"
              icon={TrendingUp}
            >
              Ingresos
            </Button>
            <Button
              href="/servicios"
              variant="outline"
              size="md"
              icon={Layers}
            >
              Catálogo
            </Button>
          </div>
        }
      />

      {/* Selector de Períodos */}
      <Card className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 min-w-0 max-w-full">
        {/* Presets de período con conmutador segmentado canónico */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none min-w-0 max-w-full">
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

        {/* Fechas personalizadas */}
        <form
          onSubmit={aplicarFiltroPersonalizado}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs w-full lg:w-auto min-w-0"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto min-w-0">
            <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
              <span className="text-xs font-medium text-zinc-500 sm:hidden w-12 shrink-0">Desde:</span>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                aria-label="Fecha inicio"
                className="h-9 w-full sm:w-36 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-800 focus:border-[#7aa2f7] focus:outline-none dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] min-w-0"
              />
            </div>
            <span className="hidden sm:inline text-zinc-400 text-center">a</span>
            <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
              <span className="text-xs font-medium text-zinc-500 sm:hidden w-12 shrink-0">Hasta:</span>
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                aria-label="Fecha fin"
                className="h-9 w-full sm:w-36 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-800 focus:border-[#7aa2f7] focus:outline-none dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] min-w-0"
              />
            </div>
          </div>
          <Button
            type="submit"
            variant="secondary"
            size="md"
            className="w-full sm:w-auto shrink-0"
          >
            Filtrar
          </Button>
        </form>
      </Card>

      {/* Tarjetas KPI de rotación */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* Líder en Facturación */}
        <KpiCard
          title="Mayor Facturación"
          value={resumenInicial.servicio_lider_ingresos?.nombre ?? "Sin datos"}
          subtitle={
            resumenInicial.servicio_lider_ingresos
              ? `${formatearUSD(resumenInicial.servicio_lider_ingresos.ingresos_usd)} (${resumenInicial.servicio_lider_ingresos.porcentaje_ingresos}% del total)`
              : "0 en el período"
          }
          icon={Sparkles}
          variant="info"
        />

        {/* Líder en Volumen / Demanda */}
        <KpiCard
          title="Mayor Demanda (Piezas)"
          value={resumenInicial.servicio_lider_volumen?.nombre ?? "Sin datos"}
          subtitle={
            resumenInicial.servicio_lider_volumen
              ? `${resumenInicial.servicio_lider_volumen.cantidad_total} unidades (${resumenInicial.servicio_lider_volumen.porcentaje_cantidad}% del volumen)`
              : "0 en el período"
          }
          icon={Flame}
          variant="success"
        />

        {/* Total Facturado en Servicios */}
        <KpiCard
          title="Total Facturado"
          value={formatearUSD(resumenInicial.total_ingresos_usd)}
          subtitle={`En ${resumenInicial.total_ordenes_procesadas} órdenes procesadas`}
          icon={DollarSign}
        />

        {/* Total de Trabajos/Ítems Producidos */}
        <KpiCard
          title="Unidades Producidas"
          value={resumenInicial.total_items_producidos}
          subtitle="Piezas y renglones confeccionados"
          icon={Package}
        />
      </div>

      {/* Alerta de servicios sin demanda */}
      {resumenInicial.servicios_sin_demanda.length > 0 && (
        <Alert
          variant="warning"
          icon={AlertCircle}
          title={`${resumenInicial.servicios_sin_demanda.length} servicio${resumenInicial.servicios_sin_demanda.length === 1 ? "" : "s"} sin rotación en este período`}
        >
          Los siguientes servicios del catálogo no registraron ninguna orden:{" "}
          <span className="font-semibold">
            {resumenInicial.servicios_sin_demanda.map((s) => s.nombre).join(", ")}
          </span>
          .
        </Alert>
      )}

      {/* Visualización de Barras de Participación */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
          Participación de Facturación por Servicio
        </h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Distribución porcentual de los ingresos generados en el período seleccionado.
        </p>

        <div className="mt-6 space-y-4">
          {metricasIniciales.slice(0, 6).map((item) => (
            <div key={item.servicio_id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {item.nombre}
                </span>
                <span className="font-mono text-zinc-600 dark:text-zinc-400">
                  {formatearUSD(item.ingresos_usd)} ({item.porcentaje_ingresos}%)
                </span>
              </div>
              <ProgressBar
                value={item.porcentaje_ingresos}
                variant="info"
                size="md"
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Tabla detallada de rotación */}
      <Card className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 px-4 sm:px-6 py-4 dark:border-[#24283b]">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Ranking de Servicios ({metricasIniciales.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Desglose detallado por órdenes, piezas producidas y facturación
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">Ordenar por:</span>
            <CustomSelect<CriterioOrdenRotacion>
              value={criterio}
              onChange={(val) => cambiarOrden(val)}
              options={OPCIONES_CRITERIO}
              variant="header"
              size="sm"
              className="w-full sm:w-auto min-w-0"
            />
          </div>
        </div>

        {/* Vista Móvil en Tarjetas (< md) */}
        <div className="divide-y divide-zinc-200 md:hidden dark:divide-[#24283b]">
          {metricasIniciales.map((m, index) => {
            let rotacionBadge = <Badge variant="neutral" size="sm">Sin ventas</Badge>;
            if (m.cantidad_total > 0) {
              if (index < 2 && m.porcentaje_ingresos >= 25) {
                rotacionBadge = (
                  <Badge variant="success" icon={Flame} size="sm">
                    Alta rotación
                  </Badge>
                );
              } else if (m.cantidad_total >= 3) {
                rotacionBadge = <Badge variant="info" size="sm">Media rotación</Badge>;
              } else {
                rotacionBadge = <Badge variant="warning" size="sm">Baja rotación</Badge>;
              }
            }

            return (
              <div key={m.servicio_id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                      {m.nombre}
                    </span>
                    <Badge variant={m.activo ? "success" : "neutral"} size="sm">
                      {m.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </div>
                  {rotacionBadge}
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="block text-zinc-500 dark:text-zinc-400">Órdenes</span>
                    <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                      {m.ordenes_count}
                    </span>
                  </div>
                  <div>
                    <span className="block text-zinc-500 dark:text-zinc-400">Cantidad</span>
                    <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                      {m.cantidad_total} ({m.porcentaje_cantidad}%)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-zinc-500 dark:text-zinc-400">Facturación</span>
                    <span className="font-mono font-bold tabular-nums text-[#3b5998] dark:text-[#7aa2f7]">
                      {formatearUSD(m.ingresos_usd)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabla Escritorio (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300">
              <tr>
                <th className="px-6 py-3.5">Servicio</th>
                <th className="px-6 py-3.5 text-center">Estado</th>
                <th className="px-6 py-3.5 text-right">Órdenes</th>
                <th className="px-6 py-3.5 text-right">Cantidad / Piezas</th>
                <th className="px-6 py-3.5 text-right">Facturación USD</th>
                <th className="px-6 py-3.5 text-center">Nivel de Rotación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#24283b]">
              {metricasIniciales.map((m, index) => {
                let rotacionBadge = (
                  <Badge variant="neutral">
                    Sin ventas
                  </Badge>
                );

                if (m.cantidad_total > 0) {
                  if (index < 2 && m.porcentaje_ingresos >= 25) {
                    rotacionBadge = (
                      <Badge variant="success" icon={Flame}>
                        Alta rotación
                      </Badge>
                    );
                  } else if (m.cantidad_total >= 3) {
                    rotacionBadge = (
                      <Badge variant="info">
                        Media rotación
                      </Badge>
                    );
                  } else {
                    rotacionBadge = (
                      <Badge variant="warning">
                        Baja rotación
                      </Badge>
                    );
                  }
                }

                return (
                  <tr
                    key={m.servicio_id}
                    className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-[#1f202c]/50"
                  >
                    <td className="px-6 py-4 font-bold text-zinc-900 dark:text-white">
                      {m.nombre}
                    </td>

                    <td className="px-6 py-4 text-center">
                      <Badge variant={m.activo ? "success" : "neutral"} size="sm">
                        {m.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </td>

                    <td className="px-6 py-4 text-right font-mono font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                      {m.ordenes_count} {m.ordenes_count === 1 ? "orden" : "órdenes"}
                    </td>

                    <td className="px-6 py-4 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-white">
                      <div>{m.cantidad_total}</div>
                      <div className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400">
                        {m.porcentaje_cantidad}% volumen
                      </div>
                    </td>

                    <td className="px-6 py-4 text-right font-mono font-bold tabular-nums text-[#3b5998] dark:text-[#7aa2f7]">
                      <div className="text-sm font-extrabold">{formatearUSD(m.ingresos_usd)}</div>
                      <div className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400">
                        {m.porcentaje_ingresos}% ingresos
                      </div>
                    </td>

                    <td className="px-6 py-4 text-center">{rotacionBadge}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

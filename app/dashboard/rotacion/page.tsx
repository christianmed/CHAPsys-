import { redirect } from "next/navigation";
import {
  obtenerRangoFechasPreset,
  type PresetFecha,
} from "@/lib/dashboard/ingresos";
import {
  calcularRotacionServicios,
  type CriterioOrdenRotacion,
  type PedidoRotacionInput,
  type ServicioCatalogo,
} from "@/lib/dashboard/rotacion-servicios";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { AccesoGerencialCard } from "@/components/shell/acceso-gerencial-card";
import { RotacionServiciosView } from "./rotacion-view";

export const instant = false;

type Props = {
  searchParams: Promise<{
    preset?: string;
    desde?: string;
    hasta?: string;
    orden?: string;
  }>;
};

type ItemRaw = {
  servicio_id: string;
  cantidad: number;
  precio_usd: number | string;
};

type PedidoRaw = {
  id: string;
  anulado: boolean | null;
  creado_en: string;
  pedido_items: ItemRaw[] | null;
};

/**
 * Métricas de rotación por servicio: mayor/menor demanda, período seleccionable (RF-13 / T-021).
 * Restringido a usuarios con rol 'gerencial' (RF-18 / RF-19).
 */
export default async function RotacionServiciosPage({ searchParams }: Props) {
  const {
    preset: presetQuery,
    desde: desdeQuery,
    hasta: hastaQuery,
    orden: ordenQuery,
  } = await searchParams;

  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const rolUsuario = perfil?.rol ?? "operativo";

  // RESTRICCIÓN DE PRIVACIDAD OPERATIVA
  if (rolUsuario !== "gerencial") {
    return (
      <AuthenticatedShell>
        <AccesoGerencialCard descripcion="Las estadísticas de demanda, rotación de servicios y rentabilidad agregada requieren rol gerencial autorizado." />
      </AuthenticatedShell>
    );
  }

  // Determinar rango de fechas
  const preset: PresetFecha =
    presetQuery === "hoy" ||
    presetQuery === "esta_semana" ||
    presetQuery === "este_mes" ||
    presetQuery === "todo"
      ? (presetQuery as PresetFecha)
      : "este_mes";

  let fechaDesde = desdeQuery;
  let fechaHasta = hastaQuery;

  if (presetQuery !== "personalizado" || !fechaDesde || !fechaHasta) {
    const rangoCalc = obtenerRangoFechasPreset(preset);
    fechaDesde = rangoCalc.desde;
    fechaHasta = rangoCalc.hasta;
  }

  // Criterio de ordenación inicial
  const criterioOrden: CriterioOrdenRotacion =
    ordenQuery === "mayor_demanda" ||
    ordenQuery === "menor_demanda" ||
    ordenQuery === "mayor_ingreso" ||
    ordenQuery === "menor_ingreso"
      ? ordenQuery
      : "mayor_demanda";

  // Cargar catálogo de servicios completo
  const { data: serviciosRaw } = await supabase
    .from("servicios")
    .select("id, nombre, activo, orden")
    .order("nombre", { ascending: true });

  const catalogo: ServicioCatalogo[] = (serviciosRaw ?? []).map((s) => ({
    id: s.id,
    nombre: s.nombre,
    activo: Boolean(s.activo),
    orden: Number(s.orden) || 0,
  }));

  // Consultar pedidos y sus ítems dentro del rango
  let query = supabase
    .from("pedidos")
    .select(
      `
      id,
      anulado,
      creado_en,
      pedido_items (
        servicio_id,
        cantidad,
        precio_usd
      )
    `,
    )
    .order("creado_en", { ascending: false });

  if (fechaDesde) {
    query = query.gte("creado_en", fechaDesde);
  }
  if (fechaHasta) {
    query = query.lte("creado_en", fechaHasta);
  }

  const { data: pedidosRaw } = await query.returns<PedidoRaw[]>();

  const pedidosMapeados: PedidoRotacionInput[] = (pedidosRaw ?? []).map((p) => ({
    id: p.id,
    anulado: Boolean(p.anulado),
    creado_en: p.creado_en,
    items: (p.pedido_items ?? []).map((it) => ({
      servicio_id: it.servicio_id,
      cantidad: Number(it.cantidad) || 0,
      precio_usd: Number(it.precio_usd) || 0,
    })),
  }));

  const { metricasPorServicio, resumen } = calcularRotacionServicios(
    catalogo,
    pedidosMapeados,
    criterioOrden,
  );

  return (
    <AuthenticatedShell>
      <RotacionServiciosView
        metricasIniciales={metricasPorServicio}
        resumenInicial={resumen}
        presetInicial={preset}
        criterioInicial={criterioOrden}
        desdeInicial={desdeQuery}
        hastaInicial={hastaQuery}
      />
    </AuthenticatedShell>
  );
}

import { redirect } from "next/navigation";
import { obtenerRangoFechasPreset, type PagoMétrica, type PresetFecha } from "@/lib/dashboard/ingresos";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { AccesoGerencialCard } from "@/components/shell/acceso-gerencial-card";
import { DashboardView } from "./dashboard-view";

export const instant = false;

type Props = {
  searchParams: Promise<{
    preset?: string;
    desde?: string;
    hasta?: string;
  }>;
};

type DashboardPagoQuery = {
  id: string;
  pedido_id: string;
  monto: number;
  moneda: string;
  referencia: string | null;
  creado_en: string;
  tasas_cambio: { valor_bs_por_usd?: number | string } | null;
  pedidos: {
    numero_orden?: number;
    clientes?: { nombre?: string } | Array<{ nombre?: string }>;
  } | null;
};

/**
 * Dashboard gerencial: ingresos por moneda y fechas (RF-11 / T-019).
 * Restringido a usuarios con rol 'gerencial' (RF-18).
 */
export default async function DashboardPage({ searchParams }: Props) {
  const { preset: presetQuery, desde: desdeQuery, hasta: hastaQuery } =
    await searchParams;

  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const rolUsuario = perfil?.rol ?? "operativo";

  // RESTRICCIÓN DE PRIVACIDAD: El perfil operativo no tiene acceso a cifras financieras globales
  if (rolUsuario !== "gerencial") {
    return (
      <AuthenticatedShell>
        <AccesoGerencialCard descripcion="Las cifras consolidadas de facturación, ingresos por moneda y métricas globales del negocio son privadas y requieren perfil gerencial autorizado." />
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

  // Consultar pagos dentro del rango
  let query = supabase
    .from("pagos")
    .select(
      `
      id,
      pedido_id,
      monto,
      moneda,
      referencia,
      creado_en,
      tasas_cambio (
        valor_bs_por_usd
      ),
      pedidos (
        numero_orden,
        clientes (
          nombre
        )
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

  const { data: pagosRaw } = await query.returns<DashboardPagoQuery[]>();

  const pagosMapeados: PagoMétrica[] = (pagosRaw ?? []).map((p) => {
    const tasaObj = p.tasas_cambio;
    const tasaValor = Number(tasaObj?.valor_bs_por_usd) || 40.0;
    const pedidoObj = p.pedidos;

    const clienteData = Array.isArray(pedidoObj?.clientes)
      ? pedidoObj?.clientes[0]
      : pedidoObj?.clientes;

    return {
      id: p.id,
      pedidoId: p.pedido_id,
      numeroOrden: pedidoObj?.numero_orden,
      monto: Number(p.monto) || 0,
      moneda: p.moneda as "USD" | "Bs",
      referencia: p.referencia,
      tasaValor,
      creadoEn: p.creado_en,
      clienteNombre: clienteData?.nombre ?? "Cliente",
    };
  });

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DashboardView
          pagos={pagosMapeados}
          presetInicial={preset}
          desdeInicial={desdeQuery?.slice(0, 10)}
          hastaInicial={hastaQuery?.slice(0, 10)}
        />
      </div>
    </AuthenticatedShell>
  );
}

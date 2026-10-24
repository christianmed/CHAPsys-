import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { sanearTerminoBusquedaOrden } from "@/lib/pedidos/busqueda";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { Button } from "@/components/ui/button";
import { procesarPaginacionCursor } from "@/lib/paginacion/cursor";
import { PedidosDirectorioView } from "./pedidos-directorio-view";
import { type PedidoDirectorioItem } from "./pedido-detalle-vivo";

export const instant = false;

const TAMANO_PAGINA_PEDIDOS = 25;

type Props = {
  searchParams: Promise<{ q?: string; cursor?: string }>;
};

/**
 * Listado de pedidos con vista dividida asimétrica (Master-Detail 5:7),
 * búsqueda por escáner USB, pestañas de estado y ficha viva reactiva (RF-01, RF-02, RF-06).
 */
export default async function PedidosPage({ searchParams }: Props) {
  const { q, cursor } = await searchParams;
  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const rolUsuario = perfil?.rol ?? "operativo";

  const busqueda = sanearTerminoBusquedaOrden(q);
  const cursorNum = cursor ? Number(cursor) : null;
  const cursorValido =
    cursorNum !== null && !isNaN(cursorNum) && cursorNum > 0 ? cursorNum : null;

  let query = supabase
    .from("pedidos")
    .select(
      `
      id,
      numero_orden,
      estado,
      total_usd,
      creado_en,
      anulado,
      motivo_anulacion,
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
        precio_usd,
        descripcion,
        dimensiones,
        acabados,
        servicios (
          id,
          nombre
        )
      )
    `,
    )
    .order("numero_orden", { ascending: false });

  // Paginación por cursor si se navega a páginas posteriores
  if (cursorValido) {
    query = query.lt("numero_orden", cursorValido);
  }

  // Si se buscó un número de orden específico (o escaneó un código de barras)
  if (busqueda.esNumeroOrden && busqueda.numeroOrden !== null) {
    query = query.eq("numero_orden", busqueda.numeroOrden);
  } else if (busqueda.terminoLimpio !== "") {
    // Si se buscó por nombre o teléfono de cliente
    const { data: clientesCoincidentes } = await supabase
      .from("clientes")
      .select("id")
      .or(
        `nombre.ilike.%${busqueda.terminoLimpio}%,telefono.ilike.%${busqueda.terminoLimpio}%`,
      );

    const clientIds = clientesCoincidentes?.map((c) => c.id) ?? [];
    if (clientIds.length > 0) {
      query = query.in("cliente_id", clientIds);
    } else {
      // Forzar resultado vacío si ningún cliente coincide
      query = query.eq("numero_orden", -1);
    }
  }

  // Limitamos a TAMANO_PAGINA + 1 para detectar si existe página siguiente
  query = query.limit(TAMANO_PAGINA_PEDIDOS + 1);

  const { data: pedidos } = await query;
  const { datos: lista, siguienteCursor } = procesarPaginacionCursor(
    pedidos ?? [],
    TAMANO_PAGINA_PEDIDOS,
    "numero_orden",
  );

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Gestión de Pedidos"
          description="Directorio de órdenes, búsqueda rápida por escáner USB y ficha viva de taller."
          actions={
            <Button
              href="/pedidos/nuevo"
              variant="primary"
              size="md"
              icon={Plus}
            >
              Nueva Orden
            </Button>
          }
        />

        <PedidosDirectorioView
          pedidos={(lista as unknown) as PedidoDirectorioItem[]}
          q={q ?? ""}
          rolUsuario={rolUsuario}
          cursorActivo={cursorValido}
          siguienteCursor={siguienteCursor}
        />
      </div>
    </AuthenticatedShell>
  );
}

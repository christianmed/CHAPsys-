import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { sanearTerminoBusquedaOrden } from "@/lib/pedidos/busqueda";
import { ESTADOS_VALIDOS, type EstadoPedido } from "@/lib/pedidos/estados";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { Button } from "@/components/ui/button";
import { procesarPaginacionCursor } from "@/lib/paginacion/cursor";
import { PedidosDirectorioView } from "./pedidos-directorio-view";
import { type PedidoDirectorioItem } from "./pedido-detalle-vivo";

export const instant = false;

const TAMANO_PAGINA_PEDIDOS = 25;

type Props = {
  searchParams: Promise<{
    q?: string;
    cursor?: string;
    estado?: string;
    id?: string;
  }>;
};

/**
 * Listado de pedidos con vista dividida asimétrica (Master-Detail 5:7),
 * búsqueda por escáner USB, pestañas de estado en servidor y ficha viva reactiva (RF-01, RF-02, RF-06).
 */
export default async function PedidosPage({ searchParams }: Props) {
  const { q, cursor, estado, id } = await searchParams;
  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const rolUsuario = perfil?.rol ?? "operativo";

  const busqueda = sanearTerminoBusquedaOrden(q);
  const cursorNum = cursor ? Number(cursor) : null;
  const cursorValido =
    cursorNum !== null && !isNaN(cursorNum) && cursorNum > 0 ? cursorNum : null;

  const estadoValido: EstadoPedido | null =
    estado && ESTADOS_VALIDOS.includes(estado as EstadoPedido)
      ? (estado as EstadoPedido)
      : null;

  let clientIdsFiltro: string[] | null = null;
  if (!busqueda.esNumeroOrden && busqueda.terminoLimpio !== "") {
    const { data: clientesCoincidentes } = await supabase
      .from("clientes")
      .select("id")
      .or(
        `nombre.ilike.%${busqueda.terminoLimpio}%,telefono.ilike.%${busqueda.terminoLimpio}%`,
      );
    clientIdsFiltro = clientesCoincidentes?.map((c) => c.id) ?? [];
  }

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

  let conteosQuery = supabase.from("pedidos").select("estado");

  if (cursorValido) {
    query = query.lt("numero_orden", cursorValido);
  }

  if (estadoValido) {
    query = query.eq("estado", estadoValido);
  }

  if (busqueda.esNumeroOrden && busqueda.numeroOrden !== null) {
    query = query.eq("numero_orden", busqueda.numeroOrden);
    conteosQuery = conteosQuery.eq("numero_orden", busqueda.numeroOrden);
  } else if (clientIdsFiltro !== null) {
    if (clientIdsFiltro.length > 0) {
      query = query.in("cliente_id", clientIdsFiltro);
      conteosQuery = conteosQuery.in("cliente_id", clientIdsFiltro);
    } else {
      query = query.eq("numero_orden", -1);
      conteosQuery = conteosQuery.eq("numero_orden", -1);
    }
  }

  query = query.limit(TAMANO_PAGINA_PEDIDOS + 1);

  const [{ data: pedidos }, { data: filasEstado }] = await Promise.all([
    query.returns<PedidoDirectorioItem[]>(),
    conteosQuery.returns<Array<{ estado: string }>>(),
  ]);

  const { datos: lista, siguienteCursor } = procesarPaginacionCursor(
    pedidos ?? [],
    TAMANO_PAGINA_PEDIDOS,
    "numero_orden",
  );

  const conteosServidor: Record<string, number> = {
    todos: (filasEstado ?? []).length,
    recibido: 0,
    en_produccion: 0,
    listo: 0,
    entregado: 0,
  };
  for (const fila of filasEstado ?? []) {
    if (conteosServidor[fila.estado] !== undefined) {
      conteosServidor[fila.estado] += 1;
    }
  }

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
          pedidos={lista}
          q={q ?? ""}
          estadoInicial={estadoValido ?? "todos"}
          pedidoInicialId={id ?? null}
          conteosServidor={conteosServidor}
          rolUsuario={rolUsuario}
          cursorActivo={cursorValido}
          siguienteCursor={siguienteCursor}
        />
      </div>
    </AuthenticatedShell>
  );
}

import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { procesarPaginacionCursor } from "@/lib/paginacion/cursor";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import {
  ClientesDirectorioView,
  type ClienteItem,
} from "./clientes-directorio-view";

export const instant = false;

const TAMANO_PAGINA_CLIENTES = 25;

const SELECT_CLIENTE_DIRECTORIO =
  "id,nombre,telefono,notas,creado_en,pedidos(id,numero_orden,total_usd,anulado,estado,creado_en,pagos(monto,moneda),tasas_cambio(valor_bs_por_usd))";

/**
 * Listado de clientes con Vista Dividida Master-Detail 5:7 (RF-01 / RF-14):
 * búsqueda por nombre o teléfono, recurrencia, saldos por cobrar, historial completo y edición inline.
 */
export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { user, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const { q: qCrudo, cursor: cursorCrudo, id: idCrudo } = await searchParams;

  const q = (Array.isArray(qCrudo) ? qCrudo[0] : (qCrudo ?? ""))
    .trim()
    .replace(/[,()%_]/g, "")
    .slice(0, 80);

  const cursor = (
    Array.isArray(cursorCrudo) ? cursorCrudo[0] : (cursorCrudo ?? "")
  ).trim();

  const clienteInicialId = (
    Array.isArray(idCrudo) ? idCrudo[0] : (idCrudo ?? "")
  ).trim();

  let query = supabase.from("clientes").select(SELECT_CLIENTE_DIRECTORIO);

  if (q) {
    query = query.or(`nombre.ilike.%${q}%,telefono.ilike.%${q}%`);
  }

  query = query.order("creado_en", { ascending: false });

  if (cursor) {
    query = query.lt("creado_en", cursor);
  }

  query = query.limit(TAMANO_PAGINA_CLIENTES + 1);

  const { data: clientes } = await query.returns<ClienteItem[]>();
  const { datos: listaBase, siguienteCursor } = procesarPaginacionCursor(
    clientes ?? [],
    TAMANO_PAGINA_CLIENTES,
    "creado_en",
  );

  let lista = listaBase;
  if (
    clienteInicialId &&
    !lista.some((c) => c.id === clienteInicialId)
  ) {
    const { data: clientePuntual } = await supabase
      .from("clientes")
      .select(SELECT_CLIENTE_DIRECTORIO)
      .eq("id", clienteInicialId)
      .returns<ClienteItem[]>()
      .maybeSingle();

    if (clientePuntual) {
      lista = [clientePuntual, ...lista];
    }
  }

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Directorio de Clientes"
          description="Búsqueda rápida por nombre o teléfono, recurrencia, cobranza e historial unificado."
          actions={
            <Button
              href="/clientes/nuevo"
              variant="primary"
              size="md"
              icon={Plus}
            >
              Nuevo Cliente
            </Button>
          }
        />

        <ClientesDirectorioView
          clientes={lista}
          q={q}
          clienteInicialId={clienteInicialId || null}
          cursorActivo={cursor ? cursor : null}
          siguienteCursor={siguienteCursor}
        />
      </div>
    </AuthenticatedShell>
  );
}

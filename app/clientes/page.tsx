import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { CursorPagination } from "@/components/ui/cursor-pagination";
import { Button } from "@/components/ui/button";
import { procesarPaginacionCursor } from "@/lib/paginacion/cursor";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import {
  ClientesDirectorioView,
  type ClienteItem,
} from "./clientes-directorio-view";

// Con Cache Components, leer la sesión (cookies) impide el shell estático:
// se bloquea la ruta con la opción documentada (`instant = false`),
// igual que en / y /login.
export const instant = false;

const TAMANO_PAGINA_CLIENTES = 25;

/**
 * Listado de clientes (RF-01): búsqueda por nombre o teléfono (formulario
 * GET) con paginación por cursor. Cada tarjeta abre el detalle/edición del cliente.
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

  const { q: qCrudo, cursor: cursorCrudo } = await searchParams;

  // El `or()` de PostgREST usa comas y paréntesis como sintaxis, y `%`/`_` son
  // comodines de ilike: se eliminan del término para que la búsqueda no rompa
  // el filtro ni amplíe coincidencias sin querer. Se limita a 80 caracteres.
  const q = (Array.isArray(qCrudo) ? qCrudo[0] : (qCrudo ?? ""))
    .trim()
    .replace(/[,()%_]/g, "")
    .slice(0, 80);

  const cursor = (
    Array.isArray(cursorCrudo) ? cursorCrudo[0] : (cursorCrudo ?? "")
  ).trim();

  let query = supabase
    .from("clientes")
    .select(
      "id,nombre,telefono,notas,creado_en,pedidos(id,numero_orden,total_usd,anulado,estado,creado_en)",
    );

  if (q) {
    query = query.or(`nombre.ilike.%${q}%,telefono.ilike.%${q}%`);
  }

  query = query.order("creado_en", { ascending: false });

  if (cursor) {
    query = query.lt("creado_en", cursor);
  }

  query = query.limit(TAMANO_PAGINA_CLIENTES + 1);

  const { data: clientes } = await query;
  const { datos: lista, siguienteCursor } = procesarPaginacionCursor(
    clientes ?? [],
    TAMANO_PAGINA_CLIENTES,
    "creado_en",
  );

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Directorio de Clientes"
          description="Búsqueda rápida por nombre o teléfono, WhatsApp y resumen de compras."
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
          clientes={lista as unknown as ClienteItem[]}
          q={q}
        />

        <CursorPagination
          baseUrl="/clientes"
          searchParams={{ q }}
          cursorActivo={cursor ? cursor : null}
          siguienteCursor={siguienteCursor}
          totalEnPagina={lista.length}
        />
      </div>
    </AuthenticatedShell>
  );
}

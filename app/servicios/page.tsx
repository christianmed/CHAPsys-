import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import {
  ServiciosDirectorioView,
  type ServicioDirectorioItem,
} from "./servicios-directorio-view";

/**
 * Catálogo de servicios (RF-04/T-007b) en patrón Master-Detail 5:7.
 * Solo el perfil gerencial administra (alta, edición inline, baja lógica o eliminación segura).
 */
export const instant = false;

export default async function ServiciosPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const esGerencial = perfil?.rol === "gerencial";
  const params = await searchParams;

  const [{ data: servicios }, { data: itemsVinculados }] = await Promise.all([
    supabase
      .from("servicios")
      .select("id,nombre,activo,orden")
      .order("orden", { ascending: true })
      .order("nombre"),
    supabase.from("pedido_items").select("servicio_id"),
  ]);

  const conteoPorServicio = new Map<string, number>();
  for (const row of itemsVinculados ?? []) {
    const sid = row.servicio_id;
    if (sid) {
      conteoPorServicio.set(sid, (conteoPorServicio.get(sid) ?? 0) + 1);
    }
  }

  const lista: ServicioDirectorioItem[] = (servicios ?? []).map((s) => ({
    id: s.id,
    nombre: s.nombre,
    activo: Boolean(s.activo),
    orden: Number(s.orden) || 0,
    pedidosAsociados: conteoPorServicio.get(s.id) ?? 0,
  }));

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Catálogo de Servicios"
          description="Servicios de impresión, acabados y prioridad en comandas de taller."
          actions={
            esGerencial ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button href="/dashboard/rotacion" variant="outline" size="md">
                  Rotación
                </Button>
                <Button
                  href="/servicios/nuevo"
                  variant="primary"
                  size="md"
                  icon={Plus}
                >
                  Nuevo Servicio
                </Button>
              </div>
            ) : null
          }
        />

        {esGerencial ? null : (
          <Alert variant="info">
            Solo la gerencia administra el catálogo de servicios.
          </Alert>
        )}

        <ServiciosDirectorioView
          serviciosIniciales={lista}
          esGerencial={esGerencial}
          servicioInicialId={params.id}
        />
      </div>
    </AuthenticatedShell>
  );
}

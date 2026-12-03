import { redirect } from "next/navigation";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { ServicioForm } from "../servicio-form";

// Con Cache Components, leer la sesión (cookies) impide el shell estático:
// se bloquea la ruta con la opción documentada (`instant = false`),
// igual que en / y /login.
export const instant = false;

/**
 * Alta de servicio (RF-04/T-007b): guarda de sesión y de rol. Solo el perfil
 * gerencial administra el catálogo; el resto vuelve al listado.
 */
export default async function NuevoServicioPage() {
  const { user, perfil } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  if (perfil?.rol !== "gerencial") {
    redirect("/servicios");
  }

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Nuevo Servicio"
          description="Registra una nueva categoría de trabajo en el catálogo de producción."
        />

        <Card className="mx-auto max-w-xl p-6 sm:p-8">
          <ServicioForm modo="crear" />
        </Card>
      </div>
    </AuthenticatedShell>
  );
}

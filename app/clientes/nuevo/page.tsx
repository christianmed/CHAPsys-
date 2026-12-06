import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { ClienteForm } from "../cliente-form";

// Con Cache Components, leer la sesión (cookies) impide el shell estático:
// se bloquea la ruta con la opción documentada (`instant = false`),
// igual que en / y /login.
export const instant = false;

/** Alta de cliente (RF-01): guarda de sesión + formulario en modo "crear". */
export default async function NuevoClientePage() {
  const { user } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Nuevo Cliente"
          description="Registra un cliente en el directorio para facturar y enviar avisos de comanda."
        />

        <Card className="mx-auto max-w-xl p-6 sm:p-8">
          <ClienteForm modo="crear" />
        </Card>
      </div>
    </AuthenticatedShell>
  );
}

import { notFound, redirect } from "next/navigation";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { ServicioForm } from "../servicio-form";

// Con Cache Components, leer la sesión (cookies) impide el shell estático:
// se bloquea la ruta con la opción documentada (`instant = false`),
// igual que en / y /login.
export const instant = false;

/**
 * Detalle/edición de servicio (RF-04/T-007b): guarda de sesión y rol (solo
 * gerencial administra) y formulario en modo "editar" con los datos actuales.
 * Si el id no existe, 404.
 */
export default async function EditarServicioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  if (perfil?.rol !== "gerencial") {
    redirect("/servicios");
  }

  const { id } = await params;

  const { data: servicio } = await supabase
    .from("servicios")
    .select("id,nombre,activo,orden")
    .eq("id", id)
    .maybeSingle();

  if (!servicio) {
    notFound();
  }

  // Verificar si existen pedidos vinculados a este servicio
  const { count: pedidosAsociados } = await supabase
    .from("pedido_items")
    .select("id", { count: "exact", head: true })
    .eq("servicio_id", id);

  return (
    <AuthenticatedShell>
      <div className="mx-auto max-w-xl space-y-6">
        <PageHeader
          title={servicio.nombre}
          description="Modifica los parámetros y disponibilidad del servicio."
        />

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-[#24283b] dark:bg-[#1a1b26]">
          <ServicioForm
            modo="editar"
            servicio={{
              id: servicio.id,
              nombre: servicio.nombre,
              orden: servicio.orden,
              activo: servicio.activo,
            }}
            pedidosAsociados={pedidosAsociados ?? 0}
          />
        </section>
      </div>
    </AuthenticatedShell>
  );
}

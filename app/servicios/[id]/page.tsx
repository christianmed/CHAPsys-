import { redirect } from "next/navigation";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";

export const instant = false;

/**
 * Redirección unificada al catálogo Master-Detail de `/servicios`.
 * Conserva marcadores o enlaces directos `/servicios/[id]` abriendo
 * automáticamente el servicio en el panel inspector derecho.
 */
export default async function EditarServicioRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  redirect(`/servicios?id=${encodeURIComponent(id)}`);
}

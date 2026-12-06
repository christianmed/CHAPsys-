import { redirect } from "next/navigation";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";

export const instant = false;

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Redirección unificada al directorio Master-Detail de /clientes.
 * Preserva deep-links y marcadores antiguos (/clientes/[id]) sin mantener
 * una vista huérfana duplicada.
 */
export default async function ClienteHistorialRedirectPage({ params }: PageProps) {
  const { user } = await obtenerUsuarioSesion();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  redirect(`/clientes?id=${encodeURIComponent(id)}`);
}

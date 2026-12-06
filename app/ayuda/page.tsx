import {
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section";

export const instant = false;

/**
 * Vista de Guía Rápida y Manual Operativo por Perfil (T-028).
 */
export default async function AyudaPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("rol")
    .eq("usuario_id", user.id)
    .maybeSingle();

  const rol = perfil?.rol ?? "operativo";

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <PageHeader
          title="Guía Rápida de Uso"
          description="Manual operativo por perfil para el personal del taller de imprenta (v1.0.0)."
        />

        {/* Banner de perfil actual */}
        <Card className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:border dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Rol activo en el sistema</span>
              <p className="text-sm font-bold capitalize text-zinc-900 dark:text-zinc-100">
                {rol}
              </p>
            </div>
          </div>
          <Button href="/taller" variant="primary" size="sm">
            Ir al Taller
          </Button>
        </Card>

        {/* Sección 1: Perfil Mostrador y Recepción */}
        <Card className="p-6">
          <section aria-labelledby="perfil-mostrador">
            <SectionHeader
              level={2}
              id="perfil-mostrador"
              className="border-b border-zinc-100 pb-3 dark:border-[#24283b]"
              title={
                <span className="flex items-center gap-2 text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  <Clock className="size-5 text-[#3b5998] dark:text-[#7aa2f7]" />
                  <span>1. Mostrador y Recepción (Registro &lt; 2 minutos)</span>
                </span>
              }
            />

            <div className="mt-4 grid gap-6 sm:grid-cols-2 sm:divide-x divide-zinc-200 dark:divide-[#24283b]">
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Paso A: Registrar la orden
                </h3>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Ingresa a <strong>Nueva Orden</strong> desde el menú o el panel de inicio. Selecciona o crea el cliente con su WhatsApp y añade servicios, medidas en m² y acabados.
                </p>
              </div>

              <div className="space-y-1.5 sm:pl-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Paso B: Cobranza y Comanda
                </h3>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Registra abonos en USD efectivo o Pago Móvil (Bs.). La tasa oficial BCV se aplica al centavo. Guarda e imprime la <strong>Comanda Técnica</strong> con código QR y de barras.
                </p>
              </div>
            </div>
          </section>
        </Card>

        {/* Sección 2: Perfil Taller y Operarios */}
        <Card className="p-6">
          <section aria-labelledby="perfil-taller">
            <SectionHeader
              level={2}
              id="perfil-taller"
              className="border-b border-zinc-100 pb-3 dark:border-[#24283b]"
              title={
                <span className="flex items-center gap-2 text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  <Flame className="size-5 text-[#966b24] dark:text-[#e0af68]" />
                  <span>2. Taller y Producción (Tablero Táctil)</span>
                </span>
              }
            />

            <ul className="mt-4 grid gap-4 sm:grid-cols-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#2e6237] dark:text-[#9ece6a]" />
                <span>
                  <strong>Recibido:</strong> Lee el código de barras o pulsa &quot;Iniciar Producción&quot; al cargar el rollo o material en máquina.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#2e6237] dark:text-[#9ece6a]" />
                <span>
                  <strong>En Producción:</strong> Al terminar impresión, corte, laminado y empaque, pulsa &quot;Listo para Retiro&quot;.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <MessageCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#2e6237] dark:text-[#9ece6a]" />
                <span>
                  <strong>Listo para Retiro y Entrega:</strong> Envía el aviso por WhatsApp y recuerda que el sistema exige saldo $0.00 (o cobrar saldo contra entrega) para marcar la orden como entregada.
                </span>
              </li>
            </ul>
          </section>
        </Card>

        {/* Sección 3: Perfil Gerencial */}
        <Card className="p-6">
          <section aria-labelledby="perfil-gerencial">
            <SectionHeader
              level={2}
              id="perfil-gerencial"
              className="border-b border-zinc-100 pb-3 dark:border-[#24283b]"
              title={
                <span className="flex items-center gap-2 text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  <TrendingUp className="size-5 text-[#2e6237] dark:text-[#9ece6a]" />
                  <span>3. Gerencia y Finanzas</span>
                </span>
              }
            />

            <dl className="mt-4 max-w-4xl divide-y divide-zinc-100 text-xs text-zinc-600 dark:divide-[#24283b] dark:text-zinc-300">
              <div className="py-3 first:pt-0 sm:grid sm:grid-cols-4 sm:gap-4">
                <dt className="font-bold text-zinc-900 dark:text-zinc-100">Tasas BCV y Sidebar</dt>
                <dd className="mt-1 sm:col-span-3 sm:mt-0 leading-relaxed">
                  Visualiza en la barra lateral las tasas oficiales de <strong>Hoy</strong> y <strong>Mañana</strong> (USD y EUR). Los acordeones memorizan su estado al navegar y la gerencia sincroniza vigencias desde <strong>Tasas BCV</strong>.
                </dd>
              </div>
              <div className="py-3 sm:grid sm:grid-cols-4 sm:gap-4">
                <dt className="font-bold text-zinc-900 dark:text-zinc-100">Cuentas por Cobrar</dt>
                <dd className="mt-1 sm:col-span-3 sm:mt-0 leading-relaxed">
                  Supervisa la cartera pendiente en 4 tramos de antigüedad con recordatorios formales por WhatsApp a un toque.
                </dd>
              </div>
              <div className="py-3 last:pb-0 sm:grid sm:grid-cols-4 sm:gap-4">
                <dt className="font-bold text-zinc-900 dark:text-zinc-100">Reportes y Exportación</dt>
                <dd className="mt-1 sm:col-span-3 sm:mt-0 leading-relaxed">
                  En el <strong>Dashboard Financiero</strong> descarga libros en CSV o genera reportes ejecutivos listos para imprimir en PDF.
                </dd>
              </div>
            </dl>
          </section>
        </Card>

        {/* Preguntas frecuentes */}
        <Card className="border-dashed p-6">
          <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
            <HelpCircle aria-hidden="true" className="size-5 text-zinc-500 dark:text-zinc-400" />
            <h2 className="text-sm font-bold">¿Tienes dudas o necesitas asistencia?</h2>
          </div>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            El sistema incluye auditoría inmutable de todas las anulaciones y modificaciones de pedidos. Para reportes de incidencias o soporte técnico presencial, comunícate con la administración del taller.
          </p>
        </Card>
      </div>
    </AuthenticatedShell>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ThemeToggleButton } from "@/components/shell/theme-toggle-button";
import { LoginForm } from "./login-form";

/**
 * Página de acceso (RF-18). Se usa desde el mostrador (tablet/móvil), por eso
 * la tarjeta única centrada y los controles de 44px.
 *
 * Con Cache Components (next.config.ts), `cookies()` fuera de <Suspense>
 * impide prerenderizar la ruta; como toda la página depende de la sesión
 * ("si ya hay sesión, ir al home") se opta por bloquear con `instant = false`,
 * la opción documentada para rutas que no pueden tener shell estático.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Iniciar sesión · APSys",
};

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/");
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-10 font-sans dark:bg-[#16161e] sm:px-6">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggleButton size="sm" />
      </div>

      <main className="flex w-full max-w-sm flex-col gap-6">
        <header className="text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-zinc-900 font-mono text-base font-black tracking-tighter text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900">
            AP
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
            Iniciar sesión
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            Gestión y notificación de pedidos.
          </p>
        </header>

        <Card className="p-6 sm:p-8">
          <LoginForm />
        </Card>
      </main>
    </div>
  );
}

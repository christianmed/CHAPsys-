import React from "react";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Props = {
  descripcion: string;
  volverHref?: string;
  volverLabel?: string;
};

/**
 * Pantalla uniforme para restringir vistas ejecutivas al perfil gerencial.
 */
export function AccesoGerencialCard({
  descripcion,
  volverHref = "/pedidos",
  volverLabel = "Volver a Pedidos",
}: Props) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md space-y-4 p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-[#cf9b4e] dark:bg-amber-950/30 dark:text-[#e0af68]">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Acceso Reservado a Gerencia
        </h1>
        <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {descripcion}
        </p>
        <div className="pt-2">
          <Button
            href={volverHref}
            variant="primary"
            size="lg"
            icon={ArrowLeft}
            className="w-full"
          >
            {volverLabel}
          </Button>
        </div>
      </Card>
    </div>
  );
}

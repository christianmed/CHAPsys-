"use client";

import { ChevronDown, ChevronUp, History } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export type TasaHistorialFila = {
  id: string;
  valorFormateado: string;
  vigenteDesdeFormateado: string;
  estadoVariante: "success" | "warning" | "neutral";
  etiquetaEstado: string;
};

type Props = {
  filas: TasaHistorialFila[];
  limiteInicial?: number;
};

/**
 * Tarjeta colapsable de histórico inmutable de tasas BCV.
 * Muestra por defecto las últimas 10 vigencias para evitar scroll excesivo en móvil
 * y permite expandir el histórico completo con 1 toque.
 */
export function TasasHistorialCard({ filas, limiteInicial = 10 }: Props) {
  const [expandido, setExpandido] = useState(false);

  const hayMas = filas.length > limiteInicial;
  const visibles = expandido ? filas : filas.slice(0, limiteInicial);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-[#24283b]">
        <div className="flex items-center gap-2">
          <History aria-hidden="true" className="size-4 text-zinc-400" />
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
            Histórico ({filas.length})
          </h2>
        </div>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Cronológico inverso
        </span>
      </div>

      {filas.length === 0 ? (
        <EmptyState
          icon={History}
          title="Sin histórico de tasas"
          description="Aún no hay vigencias registradas en la base de datos."
          className="rounded-none border-0 shadow-none py-10"
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300">
                <tr>
                  <th className="px-6 py-3.5">Valor (Bs. / USD)</th>
                  <th className="px-6 py-3.5">Vigente Desde</th>
                  <th className="px-6 py-3.5 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-[#24283b]">
                {visibles.map((fila) => (
                  <tr
                    key={fila.id}
                    className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-[#1f202c]/50"
                  >
                    <td className="px-6 py-3.5 font-mono font-bold tabular-nums text-zinc-900 dark:text-white">
                      Bs. {fila.valorFormateado}
                    </td>
                    <td className="px-6 py-3.5 text-zinc-600 dark:text-zinc-400">
                      {fila.vigenteDesdeFormateado}
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <Badge variant={fila.estadoVariante} size="sm">
                        {fila.etiquetaEstado}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hayMas ? (
            <div className="flex items-center justify-between border-t border-zinc-200 px-6 py-3 dark:border-[#24283b]">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                Mostrando {visibles.length} de {filas.length} vigencias
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={expandido ? ChevronUp : ChevronDown}
                onClick={() => setExpandido((v) => !v)}
              >
                {expandido
                  ? `Mostrar solo últimas ${limiteInicial}`
                  : `Ver los ${filas.length} registros históricos`}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}

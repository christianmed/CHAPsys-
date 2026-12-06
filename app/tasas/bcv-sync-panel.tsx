"use client";

import {
  CheckCircle2,
  Clock,
  Euro,
  Loader2,
  RefreshCw,
  Wifi,
} from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTasas } from "@/context/tasas-context";
import {
  esTasaBcvFutura,
  calcularDiferenciaDiasCaracas,
  obtenerNombreDiaSemanaCaracas,
  formatearTasaBs,
} from "@/lib/tasas/tasas";
import {
  consultarTasasBcvEnVivo,
  sincronizarTasaBcv,
  type EstadoSincronizacionBcv,
} from "./actions";
import type { TasasBcvCompletas } from "@/lib/tasas/bcv-service";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type Props = {
  tasaActualUsd?: number;
  tasasIniciales?: TasasBcvCompletas | null;
};

/**
 * Panel de sincronización BCV con consulta en vivo de USD y EUR,
 * y botón para aplicar la tasa USD como nueva vigencia (RF-15).
 */
export function BcvSyncPanel({ tasaActualUsd, tasasIniciales }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const { refrescarTasas } = useTasas();
  const [consultando, iniciarConsulta] = useTransition();
  const [sincronizando, iniciarSync] = useTransition();

  const [tasasEnVivo, setTasasEnVivo] = useState<TasasBcvCompletas | null>(
    tasasIniciales ?? null,
  );
  const [resultadoSync, setResultadoSync] =
    useState<EstadoSincronizacionBcv | null>(null);

  const handleConsultar = () => {
    setResultadoSync(null);
    iniciarConsulta(async () => {
      const resultado = await consultarTasasBcvEnVivo();
      setTasasEnVivo(resultado);
    });
  };

  const handleSincronizar = () => {
    iniciarSync(async () => {
      const resultado = await sincronizarTasaBcv();
      setResultadoSync(resultado);
      if (resultado.exito) {
        toast({
          variant: "success",
          title: "Tasa BCV sincronizada",
          description: resultado.mensaje,
        });
        // Refrescar las tasas en vivo después de sincronizar
        const nuevasTasas = await consultarTasasBcvEnVivo();
        setTasasEnVivo(nuevasTasas);
        // Actualizar el contexto en memoria RAM (Sidebar, Header y conversores)
        await refrescarTasas();
        // Revalidar el Server Component de la ruta actual (/tasas)
        router.refresh();
      }
    });
  };

  const tasaUsdEnVivo = tasasEnVivo?.usd;
  const tasaEurEnVivo = tasasEnVivo?.eur;
  const esFutura = tasaUsdEnVivo
    ? esTasaBcvFutura(tasaUsdEnVivo.fechaActualizacion)
    : false;
  const diffDias = tasaUsdEnVivo
    ? calcularDiferenciaDiasCaracas(tasaUsdEnVivo.fechaActualizacion)
    : 0;
  const nombreDiaFuturo =
    diffDias === 1
      ? "Mañana"
      : tasaUsdEnVivo?.fechaActualizacion
      ? obtenerNombreDiaSemanaCaracas(tasaUsdEnVivo.fechaActualizacion)
      : "el Próximo Día Hábil";

  return (
    <div className="space-y-4">
      {/* Encabezado del panel */}
      <div className="flex items-center gap-2">
        <Wifi aria-hidden="true" className="size-4 text-[#3b5998] dark:text-[#7aa2f7]" />
        <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
          Sincronización BCV en Vivo
        </h2>
      </div>
      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
        Consulta las tasas oficiales del BCV desde la API pública y aplícalas
        con un solo clic.
      </p>

      {/* Botón de consulta en vivo */}
      <Button
        type="button"
        onClick={handleConsultar}
        disabled={consultando || sincronizando}
        variant="outline"
        size="md"
        className="w-full"
      >
        {consultando ? (
          <>
            <Loader2 className="size-3.5 animate-spin" />
            Consultando API...
          </>
        ) : (
          <>
            <RefreshCw className="size-3.5" />
            Consultar Tasas BCV en Vivo
          </>
        )}
      </Button>

      {/* Resultado de la consulta en vivo (divisores limpios sin card-in-a-card) */}
      {tasasEnVivo && (
        <div className="divide-y divide-zinc-200 border-t border-zinc-200 dark:divide-[#24283b] dark:border-[#24283b]">
          {/* Tasa USD */}
          {tasaUsdEnVivo ? (
            <div className="flex items-center justify-between gap-3 py-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2e6237] dark:text-[#9ece6a]">
                  USD / BCV Oficial
                </span>
                <p className="font-mono text-lg font-black tabular-nums text-zinc-900 dark:text-zinc-50">
                  Bs. {formatearTasaBs(tasaUsdEnVivo.valorBs)}
                </p>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Actualizado:{" "}
                  {new Date(
                    tasaUsdEnVivo.fechaActualizacion,
                  ).toLocaleDateString("es-VE", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              {tasaActualUsd && (
                <div className="text-right text-[10px]">
                  <span className="block text-zinc-500 dark:text-zinc-400">
                    Tu tasa actual
                  </span>
                  <span className="font-mono font-bold tabular-nums text-zinc-700 dark:text-zinc-300">
                    Bs. {formatearTasaBs(tasaActualUsd)}
                  </span>
                  {Math.abs(tasaUsdEnVivo.valorBs - tasaActualUsd) > 0.01 && (
                    <span className="mt-0.5 block font-mono font-bold tabular-nums text-[#966b24] dark:text-[#e0af68]">
                      Δ{" "}
                      {(tasaUsdEnVivo.valorBs - tasaActualUsd) > 0 ? "+" : ""}
                      {(tasaUsdEnVivo.valorBs - tasaActualUsd).toFixed(4)}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : null}

          {/* Tasa EUR (informativa) */}
          {tasaEurEnVivo ? (
            <div className="flex items-center justify-between gap-3 py-3.5">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#3b5998] dark:text-[#7aa2f7]">
                  <Euro className="size-3" />
                  EUR / BCV Oficial
                </span>
                <p className="font-mono text-lg font-black tabular-nums text-zinc-900 dark:text-zinc-50">
                  Bs. {formatearTasaBs(tasaEurEnVivo.valorBs)}
                </p>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Actualizado:{" "}
                  {new Date(
                    tasaEurEnVivo.fechaActualizacion,
                  ).toLocaleDateString("es-VE", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <Badge variant="info" size="sm">
                Solo informativa
              </Badge>
            </div>
          ) : null}

          {tasasEnVivo.error && (
            <div className="py-3">
              <Alert variant="warning">
                {tasasEnVivo.error}
              </Alert>
            </div>
          )}

          {/* Botón para aplicar la tasa USD como vigencia */}
          {tasaUsdEnVivo && (
            <div className="space-y-2 pt-3.5">
              <Button
                type="button"
                onClick={handleSincronizar}
                disabled={sincronizando || consultando}
                variant="primary"
                size="lg"
                className="w-full text-xs"
              >
                {sincronizando ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>
                      {esFutura
                        ? `Programando tasa para ${nombreDiaFuturo}...`
                        : "Aplicando tasa de hoy..."}
                    </span>
                  </>
                ) : esFutura ? (
                  <>
                    <Clock className="size-4" />
                    <span>Programar Bs. {formatearTasaBs(tasaUsdEnVivo.valorBs)} para {nombreDiaFuturo} (Día Hábil)</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    <span>Aplicar Bs. {formatearTasaBs(tasaUsdEnVivo.valorBs)} como Tasa Vigente de Hoy</span>
                  </>
                )}
              </Button>

              {esFutura && (
                <Alert variant="warning" title="Nota operativa:">
                  Esta tasa oficial entrará en vigencia automática el <strong>{nombreDiaFuturo} a las 12:00 a. m.</strong> La tasa actual permanece vigente para el cierre del día. Ya puedes usar la tasa programada para cotizar o facturar en <strong>Nuevo Pedido</strong> usando el selector interactivo.
                </Alert>
              )}
            </div>
          )}
        </div>
      )}

      {/* Feedback de sincronización */}
      {resultadoSync?.exito && (
        <Alert variant="success">
          {resultadoSync.mensaje}
        </Alert>
      )}

      {resultadoSync?.error && (
        <Alert variant="danger">
          {resultadoSync.error}
        </Alert>
      )}
    </div>
  );
}

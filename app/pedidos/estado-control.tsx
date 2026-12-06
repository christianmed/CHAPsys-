"use client";

import {
  Ban,
  CheckCircle2,
  ChevronRight,
  LoaderCircle,
  PackageCheck,
  Play,
} from "lucide-react";
import { useId, useState, useTransition } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  obtenerSiguienteEstadoSugerido,
  type EstadoPedido,
} from "@/lib/pedidos/estados";
import { cambiarEstadoPedido } from "./actions";

type Props = {
  pedidoId: string;
  estadoActual: EstadoPedido;
  rolUsuario: string;
  anulado?: boolean;
  modo?: "completo" | "solo_badge" | "solo_boton";
};

export const ESTADO_CONFIG: Record<
  EstadoPedido,
  {
    label: string;
    clasesBadge: string;
    siguienteLabel?: string;
    IconoSiguiente?: typeof Play;
    iconoColor?: string;
  }
> = {
  recibido: {
    label: "Recibido",
    clasesBadge:
      "border border-blue-200/90 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-[#7aa2f7]",
    siguienteLabel: "Iniciar producción",
    IconoSiguiente: Play,
    iconoColor: "text-[#7aa2f7]",
  },
  en_produccion: {
    label: "En Producción",
    clasesBadge:
      "border border-amber-200/90 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-[#e0af68]",
    siguienteLabel: "Listo para Retiro",
    IconoSiguiente: CheckCircle2,
    iconoColor: "text-[#9ece6a]",
  },
  listo: {
    label: "Listo para Retiro",
    clasesBadge:
      "border border-emerald-200/90 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-[#9ece6a]",
    siguienteLabel: "Entregar pedido",
    IconoSiguiente: PackageCheck,
    iconoColor: "text-[#9ece6a]",
  },
  entregado: {
    label: "Entregado",
    clasesBadge:
      "border border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300",
  },
  cancelado: {
    label: "Cancelado",
    clasesBadge:
      "border border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-[#f7768e]",
  },
};

/**
 * Control interactivo de estado de pedidos para recepción y taller (RF-05 / T-013b).
 * Permite avanzar de estado en ≤ 2 toques y cancelar pedidos con motivo (rol gerencial).
 */
export function EstadoControl({
  pedidoId,
  estadoActual,
  rolUsuario,
  anulado = false,
  modo = "completo",
}: Props) {
  const { toast } = useToast();
  const motivoId = useId();
  const [pendiente, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [mostrarModalCancelar, setMostrarModalCancelar] = useState(false);
  const [motivoCancelacion, setMotivoCancelacion] = useState("");

  const config = ESTADO_CONFIG[estadoActual] ?? ESTADO_CONFIG.recibido;
  const siguienteEstado = obtenerSiguienteEstadoSugerido(estadoActual);
  const esTerminal = estadoActual === "entregado" || estadoActual === "cancelado" || anulado;
  const puedeCancelar = rolUsuario === "gerencial" && !esTerminal;

  const handleAvanzar = (nuevo: EstadoPedido) => {
    setError(null);
    const estadoPrevio = estadoActual;
    startTransition(async () => {
      const res = await cambiarEstadoPedido(pedidoId, nuevo);
      if (!res.ok && res.error) {
        setError(res.error);
      } else {
        const metaNuevo = ESTADO_CONFIG[nuevo];
        toast({
          variant: "success",
          title: `Estado actualizado a ${metaNuevo?.label ?? nuevo}`,
          action:
            nuevo !== "entregado"
              ? {
                  label: "Deshacer",
                  onClick: () => {
                    startTransition(async () => {
                      await cambiarEstadoPedido(pedidoId, estadoPrevio);
                    });
                  },
                }
              : undefined,
        });
      }
    });
  };

  const handleConfirmarCancelar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!motivoCancelacion.trim()) return;

    setError(null);
    startTransition(async () => {
      const res = await cambiarEstadoPedido(
        pedidoId,
        "cancelado",
        motivoCancelacion,
      );
      if (!res.ok && res.error) {
        setError(res.error);
      } else {
        setMostrarModalCancelar(false);
        setMotivoCancelacion("");
      }
    });
  };

  // Modo solo_badge: solo muestra la píldora informativa de estado
  if (modo === "solo_badge") {
    return (
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${config.clasesBadge}`}
      >
        {config.label}
      </span>
    );
  }

  // Modo solo_boton: solo muestra el botón de acción rápida de avance de estado
  if (modo === "solo_boton") {
    if (!siguienteEstado || anulado) return null;

    const Icono = config.IconoSiguiente ?? ChevronRight;
    const colorIcono = config.iconoColor ?? "text-[#7aa2f7]";

    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pendiente}
          onClick={() => handleAvanzar(siguienteEstado)}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-zinc-900 bg-zinc-900 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-zinc-800 hover:border-zinc-800 touch-manipulation active:scale-[0.97] disabled:opacity-60 dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc] dark:hover:bg-[#252b42] dark:hover:border-[#7aa2f7]/50"
        >
          {pendiente ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Icono className={`size-3.5 shrink-0 ${colorIcono}`} />
          )}
          <span>{config.siguienteLabel}</span>
        </button>

        {error ? (
          <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${config.clasesBadge}`}
        >
          {config.label}
        </span>

        {/* Botón de acción rápida: avanzar al siguiente estado en 1 toque */}
        {siguienteEstado && !anulado ? (
          <button
            type="button"
            disabled={pendiente}
            onClick={() => handleAvanzar(siguienteEstado)}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-zinc-900 bg-zinc-900 px-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-zinc-800 disabled:opacity-60 dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc] dark:hover:bg-[#252b42]"
          >
            {pendiente ? (
              <LoaderCircle className="size-3 animate-spin" />
            ) : config.IconoSiguiente ? (
              <config.IconoSiguiente className="size-3" />
            ) : (
              <ChevronRight className="size-3" />
            )}
            {config.siguienteLabel}
          </button>
        ) : null}

        {/* Botón de cancelar para gerencial */}
        {puedeCancelar ? (
          <button
            type="button"
            disabled={pendiente}
            onClick={() => setMostrarModalCancelar(true)}
            aria-label="Cancelar pedido"
            className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-red-200 px-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Ban className="size-3" /> Cancelar
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-right text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {/* Modal para ingresar motivo de cancelación obligatoria (RF-16 / T-013) */}
      <Modal
        isOpen={mostrarModalCancelar}
        onClose={() => {
          setMostrarModalCancelar(false);
          setMotivoCancelacion("");
        }}
        maxWidth="sm"
        title={
          <span className="flex items-center gap-2 text-[#a83246] dark:text-[#f7768e]">
            <Ban className="size-4" />
            <span>Cancelar pedido</span>
          </span>
        }
        description="La anulación de una orden de producción es irreversible y requiere un motivo justificado para la auditoría."
      >
        <form onSubmit={handleConfirmarCancelar} className="space-y-4">
          <div>
            <label
              htmlFor={motivoId}
              className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Motivo obligatorio de anulación
            </label>
            <textarea
              id={motivoId}
              rows={3}
              required
              placeholder="Ej: Archivo defectuoso, cliente no aprobó prueba de color..."
              value={motivoCancelacion}
              onChange={(e) => setMotivoCancelacion(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-xs text-zinc-900 focus:border-[#7aa2f7] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#7aa2f7] dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setMostrarModalCancelar(false);
                setMotivoCancelacion("");
              }}
            >
              Volver
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              disabled={pendiente || !motivoCancelacion.trim()}
            >
              {pendiente ? <LoaderCircle className="size-3 animate-spin" /> : null}
              Confirmar anulación
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

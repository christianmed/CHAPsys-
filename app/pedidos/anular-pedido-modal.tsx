"use client";

import { AlertTriangle, Ban, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { anularPedidoConAuditoria } from "./actions";

type Props = {
  pedidoId: string;
  numeroOrden: number | string;
};

export function AnularPedidoModal({ pedidoId, numeroOrden }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleConfirmar = () => {
    if (motivo.trim().length < 5) {
      setError("El motivo debe contener al menos 5 caracteres.");
      return;
    }
    setError(null);

    startTransition(async () => {
      const res = await anularPedidoConAuditoria(pedidoId, motivo);
      if (!res.ok) {
        setError(res.error ?? "No se pudo anular el pedido.");
      } else {
        setAbierto(false);
        setMotivo("");
      }
    });
  };

  return (
    <>
      <Button
        type="button"
        variant="danger"
        size="sm"
        icon={Ban}
        onClick={() => {
          setAbierto(true);
          setError(null);
        }}
        title="Anular pedido con registro de auditoría"
      >
        Anular
      </Button>

      <Modal
        isOpen={abierto}
        onClose={() => !isPending && setAbierto(false)}
        maxWidth="md"
        title={
          <span className="flex items-center gap-2 text-[#a83246] dark:text-[#f7768e]">
            <AlertTriangle className="size-4" />
            <span>Anular Pedido #{numeroOrden}</span>
          </span>
        }
        description="Esta acción es irreversible y quedará registrada en el sistema de auditoría inmutable."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setAbierto(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              onClick={handleConfirmar}
              disabled={isPending || motivo.trim().length < 5}
              isLoading={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Anulando...
                </>
              ) : (
                <>
                  <Ban className="size-3.5" />
                  Confirmar Anulación
                </>
              )}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label
              htmlFor="motivo-anulacion"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300"
            >
              Motivo obligatorio de anulación *
            </label>
            <textarea
              id="motivo-anulacion"
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Indica el motivo (ej. cliente desistió por presupuesto, error en medidas)..."
              disabled={isPending}
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#7aa2f7] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#7aa2f7] dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] dark:placeholder:text-zinc-500"
            />
            <div className="mt-1 flex justify-between text-[11px] font-mono tabular-nums text-zinc-400">
              <span>Mínimo 5 caracteres</span>
              <span>{motivo.length}/500</span>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

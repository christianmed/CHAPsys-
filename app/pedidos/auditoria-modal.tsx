"use client";

import { History, Loader2, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { consultarAuditoriaPedido } from "./actions";

type EventoAudit = {
  id: string;
  entidad: string;
  entidad_id: string;
  accion: string;
  motivo?: string | null;
  usuario_id?: string | null;
  fecha: string;
};

type Props = {
  pedidoId: string;
  numeroOrden: number | string;
};

function formatoFecha(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("es-VE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function AuditoriaModal({ pedidoId, numeroOrden }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [eventos, setEventos] = useState<EventoAudit[] | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleAbrir = () => {
    setAbierto(true);
    startTransition(async () => {
      const data = await consultarAuditoriaPedido(pedidoId);
      setEventos(data);
    });
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        icon={History}
        onClick={handleAbrir}
        title="Ver registro de auditoría inmutable"
      >
        Auditoría
      </Button>

      <Modal
        isOpen={abierto}
        onClose={() => setAbierto(false)}
        maxWidth="lg"
        title={
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[#3b5998] dark:text-[#7aa2f7]" />
            <span>Registro de Auditoría — Pedido #{numeroOrden}</span>
          </span>
        }
        description="Traza inmutable append-only de operaciones sensibles y cambios de estado"
        footer={
          <Button type="button" variant="primary" size="md" onClick={() => setAbierto(false)}>
            Cerrar
          </Button>
        }
      >
        {isPending ? (
          <div className="flex items-center justify-center py-8 gap-2 text-xs text-zinc-500">
            <Loader2 className="size-4 animate-spin" />
            Cargando traza de auditoría...
          </div>
        ) : !eventos || eventos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-500 dark:border-[#24283b]">
            No hay eventos de auditoría registrados para esta orden.
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 overflow-hidden text-xs dark:divide-[#24283b] dark:border-[#24283b] max-h-72 overflow-y-auto">
            {eventos.map((e) => (
              <div key={e.id} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900 dark:text-white uppercase tracking-wider text-[11px]">
                    Acción: {e.accion}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    {formatoFecha(e.fecha)}
                  </span>
                </div>
                {e.motivo && (
                  <p className="text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#16161e] p-2 rounded-lg mt-1 text-[11px]">
                    <strong>Motivo:</strong> {e.motivo}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}

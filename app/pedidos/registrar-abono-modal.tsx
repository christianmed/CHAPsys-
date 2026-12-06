"use client";

import React, { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DollarSign, HandCoins } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import {
  formatearMonedaBs,
  formatearMonedaUSD,
  redondearMonedaHalfUp,
} from "@/lib/moneda";
import { registrarAbonoPedido } from "./actions";

type Props = {
  pedidoId: string;
  numeroOrden: number | string;
  saldoUsd: number;
  tasaBsPorUsd: number;
  buttonLabel?: string;
  buttonVariant?: ButtonVariant;
  buttonSize?: ButtonSize;
  onSuccess?: () => void;
};

export function RegistrarAbonoModal({
  pedidoId,
  numeroOrden,
  saldoUsd,
  tasaBsPorUsd,
  buttonLabel = "Registrar Abono",
  buttonVariant = "outline",
  buttonSize = "sm",
  onSuccess,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const formId = useId();
  const [abierto, setAbierto] = useState(false);
  const [moneda, setMoneda] = useState<"USD" | "Bs">("USD");
  const [monto, setMonto] = useState(() => saldoUsd.toFixed(2));
  const [referencia, setReferencia] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  const tasaSegura = tasaBsPorUsd > 0 ? tasaBsPorUsd : 40;
  const saldoBs = redondearMonedaHalfUp(saldoUsd * tasaSegura);

  const abrirModal = () => {
    setMoneda("USD");
    setMonto(saldoUsd.toFixed(2));
    setReferencia("");
    setError(null);
    setAbierto(true);
  };

  const cambiarMoneda = (nueva: "USD" | "Bs") => {
    setMoneda(nueva);
    setMonto(nueva === "USD" ? saldoUsd.toFixed(2) : saldoBs.toFixed(2));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const montoNum = Number(monto);
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setError("Ingresa un monto válido mayor a 0.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await registrarAbonoPedido(pedidoId, {
        monto: montoNum,
        moneda,
        referencia,
      });

      if (!res.ok) {
        setError(res.error ?? "No se pudo registrar el abono.");
        return;
      }

      setAbierto(false);
      toast({
        variant: "success",
        title: `Abono registrado en #${String(numeroOrden).replace(/^ORD-/, "")}`,
        description:
          moneda === "USD"
            ? `${formatearMonedaUSD(montoNum)} USD acreditados a la orden.`
            : `${formatearMonedaBs(montoNum)} acreditados a la orden.`,
      });
      onSuccess?.();
      router.refresh();
    });
  };

  return (
    <>
      <Button
        type="button"
        variant={buttonVariant}
        size={buttonSize}
        icon={HandCoins}
        onClick={abrirModal}
      >
        {buttonLabel}
      </Button>

      <Modal
        isOpen={abierto}
        onClose={() => setAbierto(false)}
        maxWidth="sm"
        title={`Registrar abono · #${String(numeroOrden).replace(/^#?ORD-?/, "")}`}
        description={`Saldo pendiente actual: ${formatearMonedaUSD(saldoUsd)} (${formatearMonedaBs(saldoBs)})`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Moneda del cobro
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-[#24283b] dark:bg-[#16161e]">
              <button
                type="button"
                onClick={() => cambiarMoneda("USD")}
                className={`flex h-9 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors ${
                  moneda === "USD"
                    ? "bg-white text-zinc-900 shadow-xs dark:border dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc]"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-[#f8fafc]"
                }`}
              >
                <DollarSign className="size-3.5" />
                Dólares (USD)
              </button>
              <button
                type="button"
                onClick={() => cambiarMoneda("Bs")}
                className={`flex h-9 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors ${
                  moneda === "Bs"
                    ? "bg-white text-zinc-900 shadow-xs dark:border dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc]"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-[#f8fafc]"
                }`}
              >
                Bolívares (Bs.)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-monto`}
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Monto a abonar ({moneda})
            </label>
            <Input
              id={`${formId}-monto`}
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
              sizeVariant="lg"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-referencia`}
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Referencia / Método de pago
            </label>
            <Input
              id={`${formId}-referencia`}
              type="text"
              sizeVariant="lg"
              placeholder="Ej: Pago Móvil BDV / Zelle / Efectivo"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setAbierto(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={pendiente}
            >
              Guardar Abono
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

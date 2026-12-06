"use client";

import { Search, UserCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";

type Props = {
  valorInicial?: string;
};

/**
 * Buscador reactivo para el directorio de clientes con atajo de teclado '/' (T-012b).
 * Mantiene la misma consistencia visual y de interacción que el buscador de pedidos.
 */
export function ClientesBuscador({ valorInicial = "" }: Props) {
  const router = useRouter();
  const [termino, setTermino] = useState(valorInicial);
  const [prevValorInicial, setPrevValorInicial] = useState(valorInicial);
  const [pendiente, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  if (valorInicial !== prevValorInicial) {
    setPrevValorInicial(valorInicial);
    setTermino(valorInicial);
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const ejecutarBusqueda = (valor: string) => {
    const limpio = valor.trim();
    startTransition(() => {
      if (limpio === "") {
        router.push("/clientes");
      } else {
        router.push(`/clientes?q=${encodeURIComponent(limpio)}`);
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ejecutarBusqueda(termino);
  };

  const limpiarBusqueda = () => {
    setTermino("");
    inputRef.current?.focus();
    startTransition(() => {
      router.push("/clientes");
    });
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full">
      <div className="relative flex items-center">
        <Input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          aria-label="Buscar cliente por nombre o teléfono"
          icon={UserCheck}
          value={termino}
          onChange={(e) => setTermino(e.target.value)}
          placeholder="Buscar cliente por nombre o teléfono... (/)"
          className="pr-20 text-sm"
          sizeVariant="lg"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {termino ? (
            <button
              type="button"
              onClick={limpiarBusqueda}
              aria-label="Limpiar búsqueda"
              className="inline-flex size-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]"
            >
              <X className="size-3.5" />
            </button>
          ) : null}

          <button
            type="submit"
            disabled={pendiente}
            aria-label="Buscar cliente"
            className="inline-flex size-8 items-center justify-center rounded-xl bg-zinc-900 text-white transition-colors hover:bg-zinc-800 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] disabled:opacity-60 dark:bg-[#f8fafc] dark:text-[#16161e] dark:hover:bg-zinc-200"
          >
            <Search className="size-3.5" />
          </button>
        </div>
      </div>
    </form>
  );
}

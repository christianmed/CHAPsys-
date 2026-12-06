"use client";

import { Banknote, ChevronDown, Euro } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { formatearEtiquetaSidebar } from "@/lib/tasas/tasas";

export interface SidebarTasasCardProps {
  tasaHoy?: number;
  tasaEurHoy?: number;
  tasaSiguiente?: number;
  tasaEurSiguiente?: number;
  fechaHoy?: string;
  fechaSiguiente?: string;
  esGerencial?: boolean;
}

// -----------------------------------------------------------------------------
// Sincronización de Persistencia de Acordeones entre Vistas y Navegaciones
// -----------------------------------------------------------------------------

function subscribeStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("apsys-tasas-acordeon-changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("apsys-tasas-acordeon-changed", callback);
  };
}

function getAcordeonHoySnapshot(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = localStorage.getItem("apsys_tasas_acordeon_hoy");
    if (val === "false") return false;
    if (val === "true") return true;
  } catch {
    // Ignorar
  }
  return true; // Abierto por defecto
}

function getAcordeonMananaSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const val = localStorage.getItem("apsys_tasas_acordeon_manana");
    if (val === "true") return true;
    if (val === "false") return false;
  } catch {
    // Ignorar
  }
  return false; // Cerrado por defecto
}

function getServerSnapshotTrue(): boolean {
  return true;
}

function getServerSnapshotFalse(): boolean {
  return false;
}

export function SidebarTasasCard({
  tasaHoy,
  tasaEurHoy,
  tasaSiguiente,
  tasaEurSiguiente,
  fechaHoy,
  fechaSiguiente,
}: SidebarTasasCardProps) {
  // Estado reactivo persistente en localStorage para que se mantenga entre páginas
  const acordeonHoyAbierto = useSyncExternalStore(
    subscribeStorage,
    getAcordeonHoySnapshot,
    getServerSnapshotTrue,
  );

  const acordeonMananaAbierto = useSyncExternalStore(
    subscribeStorage,
    getAcordeonMananaSnapshot,
    getServerSnapshotFalse,
  );

  const toggleAcordeonHoy = () => {
    try {
      const nuevo = !acordeonHoyAbierto;
      localStorage.setItem("apsys_tasas_acordeon_hoy", String(nuevo));
      window.dispatchEvent(new Event("apsys-tasas-acordeon-changed"));
    } catch {
      // Ignorar
    }
  };

  const toggleAcordeonManana = () => {
    try {
      const nuevo = !acordeonMananaAbierto;
      localStorage.setItem("apsys_tasas_acordeon_manana", String(nuevo));
      window.dispatchEvent(new Event("apsys-tasas-acordeon-changed"));
    } catch {
      // Ignorar
    }
  };

  const fechaTextoHoy = formatearEtiquetaSidebar({
    fechaVigencia: fechaHoy,
    esTasaActiva: true,
  });
  const fechaTextoManana = formatearEtiquetaSidebar({
    fechaVigencia: fechaSiguiente,
    esTasaActiva: false,
  });

  const hayTasaManana = Boolean(
    (tasaSiguiente && tasaSiguiente > 0) || (tasaEurSiguiente && tasaEurSiguiente > 0)
  );

  return (
    <div className="mx-3 mt-2.5">
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white text-xs shadow-2xs dark:border-[#24283b] dark:bg-[#1a1b26]">
        {/* 1. ENCABEZADO DE LA TARJETA */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:border-[#24283b] dark:text-zinc-500">
          <span>Tasas Referenciales BCV</span>

          <Link
            href="/tasas"
            className="text-[10px] font-semibold text-[#4f8a5a] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] rounded dark:text-[#9ece6a]"
          >
            Ajustar
          </Link>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-[#24283b]">
          {/* 2. ACORDEÓN 1: HOY (superficie neutra sin cajas anidadas) */}
          <div>
            <button
              type="button"
              onClick={toggleAcordeonHoy}
              aria-expanded={acordeonHoyAbierto}
              className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-zinc-50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7aa2f7] dark:hover:bg-[#1f202c]"
            >
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                  {fechaTextoHoy}
                </span>
              </div>

              <ChevronDown
                className={`size-3.5 text-zinc-400 transition-transform duration-200 dark:text-zinc-500 ${
                  acordeonHoyAbierto ? "rotate-180" : ""
                }`}
              />
            </button>

            {acordeonHoyAbierto && (
              <div className="apsys-accordion-in divide-y divide-zinc-100/80 border-t border-zinc-100 bg-zinc-50/50 px-3 py-1 dark:divide-[#24283b]/70 dark:border-[#24283b] dark:bg-[#16161e]/60">
                <RenglonTasa
                  divisa="USD"
                  valor={tasaHoy}
                  variante="emerald"
                  icono={<Banknote className="size-3.5" />}
                />

                <RenglonTasa
                  divisa="EUR"
                  valor={tasaEurHoy}
                  variante="blue"
                  icono={<Euro className="size-3.5" />}
                />
              </div>
            )}
          </div>

          {/* 3. ACORDEÓN 2: MAÑANA */}
          <div>
            <button
              type="button"
              onClick={toggleAcordeonManana}
              aria-expanded={acordeonMananaAbierto}
              className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-zinc-50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7aa2f7] dark:hover:bg-[#1f202c]"
            >
              <div className="flex items-center gap-2">
                {hayTasaManana ? (
                  <span className="size-2 rounded-full bg-amber-500" />
                ) : (
                  <span className="size-2 rounded-full bg-zinc-400/80 dark:bg-zinc-600" />
                )}

                <span
                  className={`text-[11px] font-bold ${
                    hayTasaManana
                      ? "text-zinc-800 dark:text-zinc-200"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {fechaTextoManana}
                </span>
              </div>

              <ChevronDown
                className={`size-3.5 text-zinc-400 transition-transform duration-200 dark:text-zinc-500 ${
                  acordeonMananaAbierto ? "rotate-180" : ""
                }`}
              />
            </button>

            {acordeonMananaAbierto && (
              <div className="apsys-accordion-in divide-y divide-zinc-100/80 border-t border-zinc-100 bg-zinc-50/50 px-3 py-1 dark:divide-[#24283b]/70 dark:border-[#24283b] dark:bg-[#16161e]/60">
                <RenglonTasa
                  divisa="USD"
                  valor={tasaSiguiente}
                  variante={hayTasaManana ? "amber" : "muted"}
                  icono={<Banknote className="size-3.5" />}
                />

                <RenglonTasa
                  divisa="EUR"
                  valor={tasaEurSiguiente}
                  variante={hayTasaManana ? "blue" : "muted"}
                  icono={<Euro className="size-3.5" />}
                />

                {!hayTasaManana && (
                  <p className="py-1 text-center text-[9px] italic text-zinc-400 dark:text-zinc-500">
                    Tasa oficial aún no emitida por el BCV
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Componente de renglón individual de divisa con cromo neutro y acento semántico en dato/icono */
function RenglonTasa({
  divisa,
  valor,
  variante,
  icono,
}: {
  divisa: "USD" | "EUR";
  valor?: number;
  variante: "emerald" | "blue" | "amber" | "muted";
  icono: React.ReactNode;
}) {
  const estilos = {
    emerald: {
      icono: "text-[#4f8a5a] dark:text-[#9ece6a]",
      etiqueta: "text-zinc-700 dark:text-zinc-300",
      valor: "text-zinc-900 dark:text-[#f8fafc]",
    },
    blue: {
      icono: "text-[#5a82d6] dark:text-[#7aa2f7]",
      etiqueta: "text-zinc-700 dark:text-zinc-300",
      valor: "text-zinc-900 dark:text-[#f8fafc]",
    },
    amber: {
      icono: "text-[#cf9b4e] dark:text-[#e0af68]",
      etiqueta: "text-zinc-700 dark:text-zinc-300",
      valor: "text-zinc-900 dark:text-[#f8fafc]",
    },
    muted: {
      icono: "text-zinc-400 dark:text-zinc-500",
      etiqueta: "text-zinc-400 dark:text-zinc-500",
      valor: "text-zinc-400 dark:text-zinc-500",
    },
  }[variante];

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className={`flex items-center gap-1.5 text-xs font-semibold ${estilos.etiqueta}`}>
        <span className={estilos.icono}>{icono}</span>
        <span>{divisa}</span>
      </div>

      <span className={`font-mono text-xs font-bold tabular-nums ${estilos.valor}`}>
        {typeof valor === "number" && !isNaN(valor) && valor > 0
          ? `Bs. ${valor.toFixed(2)}`
          : "Bs. —"}
      </span>
    </div>
  );
}

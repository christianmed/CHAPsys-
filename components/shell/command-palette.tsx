"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Clock,
  Flame,
  HelpCircle,
  Layers,
  MessageSquare,
  Package,
  PlusCircle,
  Search,
  TrendingUp,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";

export type CommandItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  keywords?: string[];
  rolRequerido?: "gerencial";
};

const COMMANDS: CommandItem[] = [
  {
    id: "nueva-orden",
    title: "Nueva Orden de Trabajo",
    description: "Registrar orden en mostrador con servicios y medidas",
    href: "/pedidos/nuevo",
    icon: PlusCircle,
    keywords: ["nuevo", "pedido", "orden", "crear", "cliente", "factura"],
  },
  {
    id: "taller",
    title: "Tablero de Taller",
    description: "Kanban táctil de producción, máquinas e impresión",
    href: "/taller",
    icon: Flame,
    keywords: ["produccion", "impresion", "corte", "maquinas", "listo", "recibido"],
  },
  {
    id: "pedidos",
    title: "Gestión de Pedidos",
    description: "Historial maestro de órdenes, estados y comandas",
    href: "/pedidos",
    icon: Package,
    keywords: ["lista", "pedidos", "ordenes", "comanda", "entrega", "auditoria"],
  },
  {
    id: "cuentas-por-cobrar",
    title: "Cuentas por Cobrar",
    description: "Saldos pendientes, antigüedad de deuda y cobranzas",
    href: "/cuentas-por-cobrar",
    icon: Wallet,
    keywords: ["cobranzas", "deuda", "morosos", "saldos", "aging", "vencimiento"],
    rolRequerido: "gerencial",
  },
  {
    id: "clientes",
    title: "Directorio de Clientes",
    description: "Fichas de clientes, historial de compras y WhatsApp",
    href: "/clientes",
    icon: Users,
    keywords: ["contactos", "telefonos", "clientes", "whatsapp", "recurrencia"],
  },
  {
    id: "servicios",
    title: "Catálogo de Servicios",
    description: "Gestión de productos, acabados y tarifas oficiales",
    href: "/servicios",
    icon: Layers,
    keywords: ["servicios", "precios", "tarifas", "vinil", "pendon", "acabados"],
  },
  {
    id: "tasas",
    title: "Control de Tasas BCV",
    description: "Tasa oficial USD/EUR y sincronización automática",
    href: "/tasas",
    icon: TrendingUp,
    keywords: ["tasas", "dolar", "euro", "bcv", "cambio", "divisa", "sincronizar"],
  },
  {
    id: "plantillas",
    title: "Plantillas WhatsApp",
    description: "Mensajes dinámicos de aviso de retiro y recordatorio",
    href: "/plantillas",
    icon: MessageSquare,
    keywords: ["plantillas", "whatsapp", "mensajes", "variables", "aviso"],
  },
  {
    id: "dashboard",
    title: "Dashboard Financiero",
    description: "Métricas consolidadas, ingresos diarios y reportes",
    href: "/dashboard",
    icon: BarChart3,
    keywords: ["dashboard", "ingresos", "metricas", "caja", "reportes", "estadisticas"],
    rolRequerido: "gerencial",
  },
  {
    id: "rotacion",
    title: "Rotación de Servicios",
    description: "Ranking de demanda, piezas producidas y facturación por servicio",
    href: "/dashboard/rotacion",
    icon: Package,
    keywords: ["rotacion", "ranking", "demanda", "servicios", "ventas"],
    rolRequerido: "gerencial",
  },
  {
    id: "recordatorios",
    title: "Recordatorios WhatsApp",
    description: "Gestión de pedidos listos y avisos de retiro",
    href: "/recordatorios",
    icon: Clock,
    keywords: ["recordatorios", "avisos", "whatsapp", "retiro", "demoras", "urgente"],
  },
  {
    id: "ayuda",
    title: "Guía Rápida & Manual",
    description: "Manual operativo por perfiles y documentación",
    href: "/ayuda",
    icon: HelpCircle,
    keywords: ["ayuda", "soporte", "manual", "guia", "preguntas", "instrucciones"],
  },
];

type Props = {
  usuarioRol?: string;
};

export function CommandPalette({ usuarioRol = "operativo" }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [indiceSeleccionado, setIndiceSeleccionado] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Escuchar atajo global Ctrl+K / Cmd+K y evento personalizado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAbierto((prev) => {
          if (!prev) {
            setBusqueda("");
            setIndiceSeleccionado(0);
            return true;
          }
          return false;
        });
      } else if (e.key === "Escape" && abierto) {
        e.preventDefault();
        setAbierto(false);
      }
    };

    const handleCustomOpen = () => {
      setBusqueda("");
      setIndiceSeleccionado(0);
      setAbierto(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("open-command-palette", handleCustomOpen);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("open-command-palette", handleCustomOpen);
    };
  }, [abierto]);

  // Autoenfoque al abrir y bloqueo estricto de scroll de fondo (previene scroll bleed)
  useEffect(() => {
    if (abierto) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);

      const originalOverflow = document.body.style.overflow;
      const originalOverscroll = document.body.style.overscrollBehavior;
      document.body.style.overflow = "hidden";
      document.body.style.overscrollBehavior = "contain";

      return () => {
        document.body.style.overflow = originalOverflow;
        document.body.style.overscrollBehavior = originalOverscroll;
      };
    }
  }, [abierto]);

  // Filtrar comandos
  const comandosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return COMMANDS.filter((cmd) => {
      if (cmd.rolRequerido === "gerencial" && usuarioRol !== "gerencial") {
        return false;
      }
      if (!q) return true;
      const coincideTitulo = cmd.title.toLowerCase().includes(q);
      const coincideDesc = cmd.description.toLowerCase().includes(q);
      const coincideKeywords = cmd.keywords?.some((k) => k.toLowerCase().includes(q));
      return coincideTitulo || coincideDesc || coincideKeywords;
    });
  }, [busqueda, usuarioRol]);

  const indiceValido = comandosFiltrados.length > 0
    ? Math.min(Math.max(0, indiceSeleccionado), comandosFiltrados.length - 1)
    : 0;

  const ejecutarAccion = (href: string) => {
    setAbierto(false);
    router.push(href);
  };

  // Navegación con teclado en lista
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (comandosFiltrados.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndiceSeleccionado((prev) =>
        prev < comandosFiltrados.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndiceSeleccionado((prev) =>
        prev > 0 ? prev - 1 : comandosFiltrados.length - 1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const seleccionado = comandosFiltrados[indiceValido];
      if (seleccionado) {
        ejecutarAccion(seleccionado.href);
      }
    }
  };

  if (!abierto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4"
    >
      {/* Backdrop con desenfoque suave */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={() => setAbierto(false)}
        aria-hidden="true"
      />

      {/* Contenedor Modal (0ms sin animación para acción invocada por teclado) */}
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-[#2f3654] dark:bg-[#1a1b26]">
        {/* Cabecera del buscador */}
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3.5 dark:border-[#24283b]">
          <Search className="size-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Buscar comando o pantalla"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setIndiceSeleccionado(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Escribe un comando o busca una pantalla..."
            className="flex-1 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          <button
            type="button"
            aria-label="Cerrar paleta de comandos"
            onClick={() => setAbierto(false)}
            className="inline-flex size-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:hover:bg-[#1f202c] dark:hover:text-zinc-200"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Lista de resultados */}
        <div className="max-h-80 overflow-y-auto overscroll-contain p-2 scrollbar-none">
          {comandosFiltrados.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No se encontraron comandos o pantallas para &quot;{busqueda}&quot;
            </div>
          ) : (
            <div className="space-y-1">
              <span className="block px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Acciones y Pantallas
              </span>
              {comandosFiltrados.map((cmd, idx) => {
                const Icon = cmd.icon;
                const estaSeleccionado = idx === indiceValido;

                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => ejecutarAccion(cmd.href)}
                    onMouseEnter={() => setIndiceSeleccionado(idx)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors touch-manipulation active:scale-[0.98] ${
                      estaSeleccionado
                        ? "bg-zinc-100 dark:bg-[#1f202c] text-zinc-900 dark:text-zinc-50"
                        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#1f202c]/50"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          estaSeleccionado
                            ? "border-zinc-300 bg-white text-zinc-900 dark:border-[#2f3654] dark:bg-[#16161e] dark:text-[#7aa2f7]"
                            : "border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-400"
                        }`}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate leading-tight">
                          {cmd.title}
                        </p>
                        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate leading-tight mt-0.5">
                          {cmd.description}
                        </p>
                      </div>
                    </div>

                    <kbd className="hidden sm:inline-block shrink-0 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-500">
                      ↵
                    </kbd>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Pie de navegación con atajos */}
        <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/70 px-4 py-2 text-[11px] text-zinc-400 dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="font-mono font-bold">↑</kbd> <kbd className="font-mono font-bold">↓</kbd> navegar
            </span>
            <span>
              <kbd className="font-mono font-bold">↵</kbd> seleccionar
            </span>
            <span>
              <kbd className="font-mono font-bold">esc</kbd> cerrar
            </span>
          </div>
          <span className="font-mono text-[10px]">APSys v1.0</span>
        </div>
      </div>
    </div>
  );
}

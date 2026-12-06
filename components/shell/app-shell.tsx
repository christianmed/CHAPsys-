"use client";

import {
  Banknote,
  ClipboardList,
  Euro,
  Flame,
  Home,
  LogOut,
  Menu,
  Search,
  Shield,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NAVIGATION_GROUPS } from "./app-nav-items";

import { SidebarTasasCard } from "./sidebar-tasas-card";
import { ThemeToggleButton } from "./theme-toggle-button";

type Props = {
  usuarioEmail: string;
  usuarioRol: string;
  tasaHoy?: number;
  tasaEurHoy?: number;
  tasaSiguiente?: number;
  tasaEurSiguiente?: number;
  fechaHoy?: string;
  fechaSiguiente?: string;
  children: ReactNode;
  accionCerrarSesion: () => Promise<void>;
};

export function AppShell({
  usuarioEmail,
  usuarioRol,
  tasaHoy,
  tasaEurHoy,
  tasaSiguiente,
  tasaEurSiguiente,
  fechaHoy,
  fechaSiguiente,
  children,
  accionCerrarSesion,
}: Props) {
  const pathname = usePathname();
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const esGerencial = usuarioRol === "gerencial";
  const navDesktopRef = useRef<HTMLElement | null>(null);

  // Restaurar la posición de scroll del Sidebar al montar o cambiar de ruta
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("apsys_sidebar_scroll");
      if (saved && navDesktopRef.current) {
        navDesktopRef.current.scrollTop = Number(saved);
      }
    } catch {
      // Ignorar restricciones de almacenamiento
    }
  }, [pathname]);

  // Cierre con Escape y bloqueo de scroll cuando el drawer móvil está abierto
  useEffect(() => {
    if (!menuMovilAbierto) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuMovilAbierto(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = originalOverflow;
    };
  }, [menuMovilAbierto]);

  const guardarScrollDesktop = () => {
    if (navDesktopRef.current) {
      try {
        sessionStorage.setItem(
          "apsys_sidebar_scroll",
          String(navDesktopRef.current.scrollTop),
        );
      } catch {
        // Ignorar
      }
    }
  };

  const estaRutaActiva = (href: string, exactMatch?: boolean) => {
    if (exactMatch) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-[100dvh] bg-zinc-50 dark:bg-[#16161e] font-sans text-zinc-900 dark:text-zinc-50">
      {/* =========================================================================
          1. SIDEBAR DESKTOP (visible en md y superior)
          ========================================================================= */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30 border-r border-zinc-200 bg-white shadow-sm dark:border-[#24283b] dark:bg-[#1a1b26]">
        {/* Branding superior y conmutador de tema */}
        <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5 dark:border-[#24283b]">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex size-9 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-sm transition group-hover:scale-105 dark:bg-zinc-100 dark:text-zinc-900">
              <span className="font-mono text-base font-black tracking-tighter">AP</span>
            </div>
            <div>
              <span className="text-base font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                APSys
              </span>
              <span className="block text-[10px] font-medium text-zinc-400 -mt-1">
                Taller de Gráfica
              </span>
            </div>
          </Link>
          <ThemeToggleButton size="sm" />
        </div>

        {/* Widget de Tasas de Cambio (Pestañas, Acordeón y Apilado conmutable) */}
        {tasaHoy && (
          <SidebarTasasCard
            tasaHoy={tasaHoy}
            tasaEurHoy={tasaEurHoy}
            tasaSiguiente={tasaSiguiente}
            tasaEurSiguiente={tasaEurSiguiente}
            fechaHoy={fechaHoy}
            fechaSiguiente={fechaSiguiente}
            esGerencial={esGerencial}
          />
        )}

        {/* Acceso rápido a Paleta de Comandos (Ctrl + K) */}
        <div className="px-3 pt-2.5 pb-1">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
            className="flex w-full items-center justify-between rounded-xl border border-zinc-200/90 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-500 transition-[transform,background-color,border-color,color] duration-150 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 touch-manipulation active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-400 dark:hover:border-[#2f3654] dark:hover:bg-[#1f202c] dark:hover:text-zinc-200"
          >
            <span className="flex items-center gap-2">
              <Search className="size-3.5 text-zinc-400 dark:text-zinc-500" />
              <span>Buscar comando...</span>
            </span>
            <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-zinc-400">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Menú de navegación agrupado */}
        <nav
          ref={navDesktopRef}
          aria-label="Navegación principal"
          onScroll={guardarScrollDesktop}
          className="flex-1 space-y-4 overflow-y-auto scrollbar-none px-3 py-3 text-xs"
        >
          {NAVIGATION_GROUPS.map((grupo) => {
            // Filtrar grupos/items que requieren rol gerencial
            const itemsFiltrados = grupo.items.filter(
              (item) => !item.rolRequerido || item.rolRequerido === usuarioRol,
            );

            if (itemsFiltrados.length === 0) return null;

            return (
              <div key={grupo.title} className="space-y-1">
                <p className="px-3 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {grupo.title}
                </p>
                <div className="space-y-1">
                  {itemsFiltrados.map((item) => {
                    const activa = estaRutaActiva(item.href, item.exactMatch);
                    const Icono = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        scroll={false}
                        aria-current={activa ? "page" : undefined}
                        onClick={guardarScrollDesktop}
                        className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                          activa
                            ? "bg-zinc-900 text-white font-semibold shadow-sm dark:bg-zinc-100 dark:text-zinc-900"
                            : "text-zinc-600 hover:bg-zinc-100/90 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icono
                            className={`size-4 transition-colors ${
                              activa
                                ? "text-white dark:text-zinc-900"
                                : "text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
                            }`}
                          />
                          <span>{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="rounded-full bg-zinc-200 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700 dark:bg-[#1f202c] dark:text-zinc-300">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Perfil del usuario autenticado al pie del Sidebar */}
        <div className="border-t border-zinc-200 p-3 dark:border-[#24283b]">
          <div className="flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50 p-2.5 dark:border-[#24283b] dark:bg-[#1f202c]">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-200 text-zinc-700 dark:bg-[#252b42] dark:text-zinc-200">
                <User className="size-4" />
              </div>
              <div className="truncate">
                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {usuarioEmail}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400 capitalize">
                  <Shield className="size-3 text-zinc-400" />
                  {usuarioRol}
                </span>
              </div>
            </div>

            <form action={accionCerrarSesion}>
              <button
                type="submit"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="flex size-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#252b42] dark:hover:text-zinc-100"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          </div>

          <div className="mt-2 flex items-center justify-between px-2 text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
            <span>APSys Taller</span>
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 dark:bg-[#1f202c] dark:text-zinc-400">
              v1.1.0
            </span>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          2. HEADER MÓVIL (visible en móviles < md)
          ========================================================================= */}
      <header className="md:hidden fixed top-0 inset-x-0 z-40 flex min-h-14 pt-[env(safe-area-inset-top,0px)] items-center justify-between gap-2 border-b border-zinc-200 bg-white/85 px-3 backdrop-blur-md dark:border-[#24283b] dark:bg-[#1a1b26]/85">
        <Link href="/" className="flex items-center gap-1.5 min-w-0 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] rounded-lg">
          <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-900 text-white font-mono font-black text-xs dark:bg-zinc-100 dark:text-zinc-900">
            AP
          </div>
          <span className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50">
            APSys
          </span>
        </Link>

        <div className="flex items-center gap-1.5 min-w-0">
          {tasaHoy && (
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-zinc-800 dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] whitespace-nowrap">
                <Banknote className="size-3 text-[#4f8a5a] dark:text-[#9ece6a] shrink-0" />
                Bs. {tasaHoy.toFixed(2)}
              </span>
              {tasaEurHoy && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-zinc-800 dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] whitespace-nowrap"
                  title={`Euro BCV Oficial: Bs. ${tasaEurHoy.toFixed(4)}`}
                >
                  <Euro className="size-3 text-[#5a82d6] dark:text-[#7aa2f7] shrink-0" />
                  Bs. {tasaEurHoy.toFixed(2)}
                </span>
              )}
              {tasaSiguiente && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-zinc-800 dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc]"
                  title={`Tasa BCV programada para mañana: Bs. ${tasaSiguiente.toFixed(4)}`}
                >
                  <span className="size-1.5 rounded-full bg-amber-500" />
                  Mañana: Bs. {tasaSiguiente.toFixed(2)}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
            aria-label="Abrir paleta de comandos"
            className="flex size-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 transition-colors hover:bg-zinc-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:border-[#24283b] dark:text-zinc-300 dark:hover:bg-[#1f202c]"
          >
            <Search className="size-4" />
          </button>

          <ThemeToggleButton size="sm" className="size-10" />

          <button
            type="button"
            onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
            aria-label="Abrir menú de navegación"
            className="flex size-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 transition-colors hover:bg-zinc-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:border-[#24283b] dark:text-zinc-300 dark:hover:bg-[#1f202c]"
          >
            {menuMovilAbierto ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </header>

      {/* Drawer deslizante para móvil */}
      {menuMovilAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          className="md:hidden fixed inset-0 z-50 flex"
        >
          <div
            className="apsys-backdrop-in fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMenuMovilAbierto(false)}
            aria-hidden="true"
          />
          <div className="apsys-drawer-in relative ml-auto flex h-full w-4/5 max-w-sm flex-col bg-white pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] shadow-xl dark:bg-[#1a1b26] dark:border-l dark:border-[#24283b]">
            <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4 dark:border-[#24283b]">
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Menú de Navegación
              </span>
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMenuMovilAbierto(false)}
                className="inline-flex size-10 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:hover:bg-[#1f202c] dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <X className="size-5" />
              </button>
            </div>

            {tasaHoy && (
              <div className="-mx-1">
                <SidebarTasasCard
                  tasaHoy={tasaHoy}
                  tasaEurHoy={tasaEurHoy}
                  tasaSiguiente={tasaSiguiente}
                  tasaEurSiguiente={tasaEurSiguiente}
                  fechaHoy={fechaHoy}
                  fechaSiguiente={fechaSiguiente}
                  esGerencial={esGerencial}
                />
              </div>
            )}

            <nav
              aria-label="Navegación móvil"
              className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 text-xs"
            >
              {NAVIGATION_GROUPS.map((grupo) => {
                const itemsFiltrados = grupo.items.filter(
                  (item) => !item.rolRequerido || item.rolRequerido === usuarioRol,
                );
                if (itemsFiltrados.length === 0) return null;

                return (
                  <div key={grupo.title} className="space-y-1.5">
                    <p className="px-2 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {grupo.title}
                    </p>
                    <div className="space-y-1.5">
                      {itemsFiltrados.map((item) => {
                        const activa = estaRutaActiva(item.href, item.exactMatch);
                        const Icono = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            aria-current={activa ? "page" : undefined}
                            onClick={() => setMenuMovilAbierto(false)}
                            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
                              activa
                                ? "bg-zinc-900 text-white font-semibold dark:bg-zinc-100 dark:text-zinc-900"
                                : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#1f202c] dark:hover:text-[#f8fafc]"
                            }`}
                          >
                            <Icono className="size-4" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            <div className="border-t border-zinc-200 p-4 dark:border-[#24283b]">
              <div className="mb-3 text-xs text-zinc-500">
                Sesión: <strong className="text-zinc-800 dark:text-zinc-200">{usuarioEmail}</strong> ({usuarioRol})
              </div>
              <form action={accionCerrarSesion}>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200/80 bg-zinc-100 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-zinc-200 dark:hover:bg-[#252b42]"
                >
                  <LogOut className="size-4" />
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          3. CONTENIDO PRINCIPAL
          ========================================================================= */}
      <div className="flex flex-1 flex-col md:pl-64 min-w-0 max-w-full overflow-x-hidden">
        <main
          id="main-content"
          className="flex-1 min-w-0 max-w-full px-4 py-6 sm:px-8 sm:py-8 pt-[calc(5rem+env(safe-area-inset-top,0px))] md:pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-8"
        >
          <div className="mx-auto max-w-6xl w-full min-w-0">{children}</div>
        </main>
      </div>

      {/* =========================================================================
          4. BOTTOM NAVIGATION BAR MÓVIL (visible en móviles < md)
          ========================================================================= */}
      <nav
        aria-label="Navegación rápida móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 flex min-h-16 pb-[env(safe-area-inset-bottom,0px)] items-center justify-around border-t border-zinc-200 bg-white/85 px-2 backdrop-blur-md shadow-lg dark:border-[#24283b] dark:bg-[#1a1b26]/85"
      >
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium transition-[transform,color] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
            pathname === "/" ? "text-zinc-900 dark:text-zinc-50 font-bold" : "text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-200"
          }`}
        >
          <Home className="size-5" />
          <span>Inicio</span>
        </Link>

        <Link
          href="/pedidos"
          aria-current={pathname.startsWith("/pedidos") ? "page" : undefined}
          className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium transition-[transform,color] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
            pathname.startsWith("/pedidos") ? "text-zinc-900 dark:text-zinc-50 font-bold" : "text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-200"
          }`}
        >
          <ClipboardList className="size-5" />
          <span>Pedidos</span>
        </Link>

        <Link
          href="/taller"
          aria-current={pathname.startsWith("/taller") ? "page" : undefined}
          className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium transition-[transform,color] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
            pathname.startsWith("/taller") ? "text-zinc-900 dark:text-zinc-50 font-bold" : "text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-200"
          }`}
        >
          <Flame className="size-5" />
          <span>Taller</span>
        </Link>

        <Link
          href="/clientes"
          aria-current={pathname.startsWith("/clientes") ? "page" : undefined}
          className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium transition-[transform,color] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] ${
            pathname.startsWith("/clientes") ? "text-zinc-900 dark:text-zinc-50 font-bold" : "text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-200"
          }`}
        >
          <Users className="size-5" />
          <span>Clientes</span>
        </Link>

        <button
          type="button"
          onClick={() => setMenuMovilAbierto(true)}
          className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium text-zinc-400 transition-[transform,color] duration-150 hover:text-zinc-600 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:text-zinc-500 dark:hover:text-zinc-200"
        >
          <Menu className="size-5" />
          <span>Menú</span>
        </button>
      </nav>
    </div>
  );
}

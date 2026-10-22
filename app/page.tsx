import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Flame,
  MessageCircle,
  Package,
  Plus,
  Printer,
  Tag,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/shell/authenticated-shell";
import { FechaEnVivoBadge } from "@/components/shell/fecha-en-vivo-badge";
import { calcularContadoresProduccion } from "@/lib/pedidos/estados";
import { mapearPedidosTaller } from "@/lib/pedidos/taller-mapper";
import { obtenerUsuarioSesion } from "@/lib/supabase/auth-cache";
import { Card, KpiCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatearFechaHoraCaracas } from "@/lib/fechas";

export const instant = false;

function normalizarWhatsAppOrden(
  telefono: string,
  clienteNombre: string,
  numeroOrden: number,
): string {
  const soloDigitos = telefono.replace(/\D/g, "");
  const numCompleto = soloDigitos.startsWith("58")
    ? soloDigitos
    : `58${soloDigitos.replace(/^0/, "")}`;
  const mensaje = encodeURIComponent(
    `Hola ${clienteNombre}, te informamos que tu orden #ORD-${String(numeroOrden).padStart(4, "0")} está lista para retiro en el taller de APSys.`,
  );
  return `https://wa.me/${numCompleto}?text=${mensaje}`;
}

/**
 * Centro de Mando Operativo y Panel de Inicio de APSys (Cockpit Operativo en Vivo).
 */
export default async function Home() {
  const { user, perfil, supabase } = await obtenerUsuarioSesion();

  if (!user) {
    redirect("/login");
  }

  const rol: string = perfil?.rol ?? "operativo";
  const esGerencial = rol === "gerencial";

  // 1. Consultar métricas operativas en vivo con estados canónicos de taller
  const { data: pedidosRaw } = await supabase
    .from("pedidos")
    .select("id, estado, anulado")
    .eq("anulado", false);

  const { porIniciar, enProduccion, listos, totalActivos } =
    calcularContadoresProduccion(pedidosRaw ?? []);

  // 2. Órdenes en producción y listas para despacho
  const { data: pedidosDespachoRaw } = await supabase
    .from("pedidos")
    .select(
      `
      id,
      numero_orden,
      estado,
      total_usd,
      creado_en,
      listo_en,
      entregado_en,
      anulado,
      cliente_id,
      clientes (
        nombre,
        telefono
      ),
      pagos (
        monto,
        moneda
      ),
      tasas_cambio (
        valor_bs_por_usd
      ),
      pedido_items (
        id,
        cantidad,
        descripcion,
        dimensiones,
        acabados,
        servicios (
          nombre
        )
      )
    `,
    )
    .eq("anulado", false)
    .in("estado", ["listo", "en_produccion"])
    .order("creado_en", { ascending: false })
    .limit(6);

  const pedidosDespacho = mapearPedidosTaller(pedidosDespachoRaw ?? []);

  // 3. Feed de Cobranza Reciente
  const { data: ultimosPagosRaw } = await supabase
    .from("pagos")
    .select(
      `
      id,
      monto,
      moneda,
      referencia,
      creado_en,
      pedidos (
        id,
        numero_orden,
        clientes (
          nombre
        )
      )
    `,
    )
    .order("creado_en", { ascending: false })
    .limit(6);

  return (
    <AuthenticatedShell>
      <div className="space-y-8">
        {/* =========================================================================
            1. BANNER DE BIENVENIDA Y ACCIONES RÁPIDAS
            ========================================================================= */}
        <Card className="relative overflow-hidden p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <FechaEnVivoBadge />
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                ¡Hola de nuevo!
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-xl">
                Panel central de operaciones del taller de gráfica. Gestiona órdenes de
                trabajo, flujo de producción táctil y cobranzas multimoneda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                href="/pedidos/nuevo"
                variant="primary"
                size="lg"
                icon={Plus}
              >
                Nueva Orden de Trabajo
              </Button>

              <Button
                href="/taller"
                variant="outline"
                size="lg"
                icon={Flame}
              >
                Tablero de Taller
              </Button>
            </div>
          </div>
        </Card>

        {/* =========================================================================
            2. KPIS EN VIVO DE PRODUCCIÓN (TALLER)
            ========================================================================= */}
        <section aria-label="Métricas del taller" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Estado de Producción en Vivo
            </h2>
            <Link
              href="/taller"
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <span>Ver tablero kanban</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {/* Activos en taller */}
            <KpiCard
              title="Activas en Taller"
              value={totalActivos}
              subtitle="Trabajos en curso"
              icon={Package}
              href="/taller?tab=activos"
            />

            {/* Recibido */}
            <KpiCard
              title="Recibido"
              value={porIniciar}
              subtitle="En cola de inicio"
              icon={ClipboardList}
              variant="info"
              href="/taller?tab=recibido"
            />

            {/* En producción */}
            <KpiCard
              title="En Producción"
              value={enProduccion}
              subtitle="En máquina / acabados"
              icon={Printer}
              variant="warning"
              href="/taller?tab=en_produccion"
            />

            {/* Listos para entrega */}
            <KpiCard
              title="Listos para Retiro"
              value={listos}
              subtitle="Aviso WhatsApp disponible"
              icon={CheckCircle2}
              variant="success"
              href="/taller?tab=listo"
            />
          </div>
        </section>

        {/* =========================================================================
            3. COCKPIT OPERATIVO EN VIVO: DESPACHOS Y FEED DE ACTIVIDAD
            ========================================================================= */}
        <section aria-label="Cockpit operativo" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Cockpit Operativo en Tiempo Real
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Órdenes listas para retiro, trabajos en producción y flujo reciente de cobranzas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Columna Principal (8): Despachos y Trabajos Listos */}
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                  <span>Despachos y Trabajos Listos</span>
                  <Badge variant="neutral" size="sm">
                    {pedidosDespacho.length} activas
                  </Badge>
                </span>
                <Link
                  href="/taller"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-[#7aa2f7] dark:hover:text-blue-300"
                >
                  <span>Ver taller kanban</span>
                  <ArrowRight className="size-3" />
                </Link>
              </div>

              {pedidosDespacho.length === 0 ? (
                <Card className="p-8 text-center border-dashed">
                  <div className="flex size-10 mx-auto items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-[#1f202c] dark:text-[#9ece6a]">
                    <CheckCircle2 className="size-5" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Cero despachos pendientes
                  </h4>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Todos los trabajos terminados han sido retirados o están en fases iniciales.
                  </p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {pedidosDespacho.map((pedido) => {
                    const esListo = pedido.estado === "listo";
                    const tieneSaldo = (pedido.saldo_usd ?? 0) > 0;
                    const clienteNombre = pedido.clientes?.nombre || "Cliente sin nombre";
                    const clienteTel = pedido.clientes?.telefono;
                    const itemsDesc = pedido.items
                      .map((i) => `${i.cantidad}x ${i.servicios?.nombre || i.descripcion || "Ítem"}`)
                      .join(", ");

                    return (
                      <Card
                        key={pedido.id}
                        disableScale
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-zinc-300 dark:hover:border-[#2f3654] transition-all"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-50 bg-zinc-100 dark:bg-[#1f202c] px-2 py-0.5 rounded-md border border-zinc-200 dark:border-[#24283b]">
                              #ORD-{String(pedido.numero_orden).padStart(4, "0")}
                            </span>
                            <Badge
                              variant={esListo ? "success" : "warning"}
                              size="sm"
                            >
                              {esListo ? "Listo para Retiro" : "En Producción"}
                            </Badge>
                            {tieneSaldo ? (
                              <span className="text-[11px] font-mono font-semibold text-amber-600 dark:text-[#e0af68]">
                                Resta: ${(pedido.saldo_usd ?? 0).toFixed(2)}
                              </span>
                            ) : (
                              <Badge variant="neutral" size="sm">
                                Pagado $0.00
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {clienteNombre}
                            </span>
                            {clienteTel && (
                              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                                • {clienteTel}
                              </span>
                            )}
                          </div>

                          {itemsDesc && (
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1">
                              {itemsDesc}
                            </p>
                          )}
                        </div>

                        {/* Botonera de acciones a 1 toque */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {esListo && clienteTel && (
                            <a
                              href={normalizarWhatsAppOrden(
                                clienteTel,
                                clienteNombre,
                                pedido.numero_orden,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Avisar por WhatsApp"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-[#9ece6a]/30 dark:bg-[#9ece6a]/10 dark:text-[#9ece6a] dark:hover:bg-[#9ece6a]/20 transition-colors"
                            >
                              <MessageCircle className="size-3.5" />
                              <span className="hidden sm:inline">WhatsApp</span>
                            </a>
                          )}

                          <Button
                            href={`/comanda/${pedido.id}?volver=/`}
                            variant="outline"
                            size="sm"
                          >
                            Comanda
                          </Button>

                          <Button
                            href="/taller"
                            variant={esListo ? "primary" : "secondary"}
                            size="sm"
                          >
                            {esListo ? "Despachar" : "Ver Taller"}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Columna Lateral (4): Feed de Cobranza y Movimientos Recientes */}
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                  <Wallet className="size-3.5 text-emerald-600 dark:text-[#9ece6a]" />
                  <span>Cobranza Reciente</span>
                </span>
                <Link
                  href="/cuentas-por-cobrar"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-[#f8fafc]"
                >
                  <span>Cuentas</span>
                  <ArrowRight className="size-3" />
                </Link>
              </div>

              <Card className="p-4 space-y-3">
                {ultimosPagosRaw && ultimosPagosRaw.length > 0 ? (
                  <div className="divide-y divide-zinc-100 dark:divide-[#24283b]">
                    {ultimosPagosRaw.map((pagoItem) => {
                      const p = pagoItem as unknown as {
                        id: string;
                        monto: number | string;
                        moneda: string;
                        referencia?: string | null;
                        creado_en: string;
                        pedidos?:
                          | {
                              id: string;
                              numero_orden: number;
                              clientes?: { nombre: string } | Array<{ nombre: string }> | null;
                            }
                          | Array<{
                              id: string;
                              numero_orden: number;
                              clientes?: { nombre: string } | Array<{ nombre: string }> | null;
                            }>
                          | null;
                      };
                      const esUsd = p.moneda === "USD";
                      const pedidoRel = Array.isArray(p.pedidos) ? p.pedidos[0] : p.pedidos;
                      const clienteRel = Array.isArray(pedidoRel?.clientes)
                        ? pedidoRel?.clientes[0]
                        : pedidoRel?.clientes;
                      const clienteNom = clienteRel?.nombre || "Mostrador";
                      const numOrd = pedidoRel?.numero_orden;

                      return (
                        <div
                          key={p.id}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {clienteNom}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 font-mono mt-0.5">
                              {numOrd ? <span>#ORD-{String(numOrd).padStart(4, "0")}</span> : null}
                              <span>•</span>
                              <span>{formatearFechaHoraCaracas(p.creado_en, true)}</span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span
                              className={`text-xs font-mono font-bold ${
                                esUsd
                                  ? "text-emerald-600 dark:text-[#9ece6a]"
                                  : "text-blue-600 dark:text-[#7aa2f7]"
                              }`}
                            >
                              {esUsd
                                ? `$${Number(p.monto).toFixed(2)}`
                                : `Bs. ${Number(p.monto).toFixed(2)}`}
                            </span>
                            <span className="block text-[10px] uppercase font-bold text-zinc-400">
                              {p.moneda}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-center py-6 text-xs text-zinc-400 dark:text-zinc-500">
                    No se registran pagos en las últimas horas.
                  </p>
                )}
              </Card>
            </div>
          </div>
        </section>

        {/* =========================================================================
            4. ACCESOS DIRECTOS COMPACTOS A MÓDULOS DE GESTIÓN
            ========================================================================= */}
        <section aria-label="Accesos rápidos" className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Navegación Rápida
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card
              href="/pedidos"
              disableScale
              className="p-3.5 flex items-center justify-between hover:border-zinc-300 dark:hover:border-[#2f3654] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1f202c] text-zinc-700 dark:text-zinc-300">
                  <ClipboardList className="size-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Pedidos
                </span>
              </div>
              <ArrowRight className="size-3.5 text-zinc-400" />
            </Card>

            <Card
              href="/clientes"
              disableScale
              className="p-3.5 flex items-center justify-between hover:border-zinc-300 dark:hover:border-[#2f3654] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1f202c] text-zinc-700 dark:text-zinc-300">
                  <Users className="size-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Clientes
                </span>
              </div>
              <ArrowRight className="size-3.5 text-zinc-400" />
            </Card>

            <Card
              href="/servicios"
              disableScale
              className="p-3.5 flex items-center justify-between hover:border-zinc-300 dark:hover:border-[#2f3654] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1f202c] text-zinc-700 dark:text-zinc-300">
                  <Tag className="size-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Servicios
                </span>
              </div>
              <ArrowRight className="size-3.5 text-zinc-400" />
            </Card>

            <Card
              href="/recordatorios"
              disableScale
              className="p-3.5 flex items-center justify-between hover:border-zinc-300 dark:hover:border-[#2f3654] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1f202c] text-zinc-700 dark:text-zinc-300">
                  <Flame className="size-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Recordatorios
                </span>
              </div>
              <ArrowRight className="size-3.5 text-zinc-400" />
            </Card>
          </div>
        </section>

        {/* =========================================================================
            5. SECCIÓN GERENCIAL Y FINANCIERA (exclusiva para rol gerencial)
            ========================================================================= */}
        {esGerencial && (
          <section
            aria-label="Módulos gerenciales"
            className="space-y-4 pt-4 border-t border-zinc-200 dark:border-[#24283b]"
          >
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Administración y Finanzas
              </h2>
              <p className="text-xs text-zinc-500">
                Métricas consolidadas, gestión de cobranza y configuración de tasas.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card
                href="/dashboard"
                disableScale
                className="group flex flex-col justify-between p-5 hover:border-zinc-300 dark:hover:border-[#2f3654]"
              >
                <div>
                  <TrendingUp className="size-5 text-emerald-600 dark:text-[#9ece6a]" />
                  <h4 className="mt-3 text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-[#9ece6a] transition-colors">
                    Dashboard de Ingresos
                  </h4>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Consolidado multimoneda USD/Bs y reportes exportables.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-[#9ece6a]">
                  <span>Abrir dashboard</span>
                  <ArrowRight className="size-3" />
                </span>
              </Card>

              <Card
                href="/cuentas-por-cobrar"
                disableScale
                className="group flex flex-col justify-between p-5 hover:border-zinc-300 dark:hover:border-[#2f3654]"
              >
                <div>
                  <Wallet className="size-5 text-rose-600 dark:text-[#f7768e]" />
                  <h4 className="mt-3 text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-rose-600 dark:group-hover:text-[#f7768e] transition-colors">
                    Cuentas por Cobrar
                  </h4>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Saldos pendientes en 4 tramos de antigüedad y avisos formales.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-[#f7768e]">
                  <span>Revisar saldos</span>
                  <ArrowRight className="size-3" />
                </span>
              </Card>

              <Card
                href="/dashboard/rotacion"
                disableScale
                className="group flex flex-col justify-between p-5 hover:border-zinc-300 dark:hover:border-[#2f3654]"
              >
                <div>
                  <Package className="size-5 text-blue-600 dark:text-[#7aa2f7]" />
                  <h4 className="mt-3 text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-[#7aa2f7] transition-colors">
                    Rotación por Servicio
                  </h4>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Demanda de catálogo, facturación por ítem y servicios sin rotación.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-[#7aa2f7]">
                  <span>Ver rotación</span>
                  <ArrowRight className="size-3" />
                </span>
              </Card>
            </div>
          </section>
        )}

        {/* =========================================================================
            6. PIE DE PÁGINA: GUÍA RÁPIDA DE USO
            ========================================================================= */}
        <Card className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:border dark:border-[#24283b] dark:bg-[#1f202c] dark:text-[#7aa2f7]">
                <BookOpen className="size-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Guía Rápida de Uso del Sistema
                </h4>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Instrucciones paso a paso para Mostrador, Operario de Taller y Gerencia.
                </p>
              </div>
            </div>

            <Link
              href="/ayuda"
              className="inline-flex h-8 items-center justify-center rounded-lg border border-transparent bg-zinc-100 px-3 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-200 touch-manipulation active:scale-[0.97] dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-zinc-200 dark:hover:bg-[#252b42] dark:hover:text-[#f8fafc]"
            >
              Consultar Guía
            </Link>
          </div>
        </Card>
      </div>
    </AuthenticatedShell>
  );
}

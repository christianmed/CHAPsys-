import type { EstadoPedido } from "@/lib/pedidos/estados";

export type PedidoTallerItem = {
  id: string;
  cantidad: number;
  descripcion?: string | null;
  dimensiones?: string | null;
  acabados?: string | null;
  ancho?: number | null;
  alto?: number | null;
  notas?: string | null;
  servicios?: {
    nombre: string;
    unidad_medida?: string;
  } | null;
};

export type PedidoTaller = {
  id: string;
  numero_orden: number;
  estado: EstadoPedido;
  creado_en: string;
  listo_en: string | null;
  entregado_en: string | null;
  anulado: boolean;
  total_usd?: number;
  saldo_usd?: number;
  tasa_bs?: number;
  clientes?: {
    nombre: string;
    telefono: string | null;
  } | null;
  items: PedidoTallerItem[];
};

export type PedidoTallerItemRaw = {
  id: string;
  cantidad: number;
  descripcion: string | null;
  dimensiones: string | null;
  acabados: string | null;
  servicios: { nombre: string } | null;
};

export type PedidoTallerRaw = {
  id: string | number;
  numero_orden: number | string;
  estado: EstadoPedido;
  creado_en: string;
  listo_en?: string | null;
  entregado_en?: string | null;
  anulado?: boolean;
  total_usd?: number | string;
  notas?: string | null;
  pedido_items?: PedidoTallerItemRaw[] | null;
  clientes?:
    | { nombre: string; telefono: string | null }
    | Array<{ nombre: string; telefono: string | null }>
    | null;
  tasas_cambio?: {
    valor_bs_por_usd?: number | string;
  } | null;
  pagos?: Array<{
    monto: number | string;
    moneda: string;
  }> | null;
};

/**
 * Función pura de mapeo para pedidos de taller.
 * Puede ser invocada de forma segura tanto desde Server Components como desde Client Components.
 */
export function mapearPedidosTaller(
  pedidosRaw: PedidoTallerRaw[] | unknown[],
): PedidoTaller[] {
  return ((pedidosRaw ?? []) as PedidoTallerRaw[]).map((pItem) => {
    const rawItems: PedidoTallerItem[] = pItem.pedido_items ?? [];

    const clienteObj = Array.isArray(pItem.clientes)
      ? (pItem.clientes[0] ?? null)
      : (pItem.clientes ?? null);

    const tasaObj = pItem.tasas_cambio;
    const tasaValor = Number(tasaObj?.valor_bs_por_usd) || 40.0;
    const listaPagos = pItem.pagos ?? [];

    const totalPagadoUsd = listaPagos.reduce((acc, pago) => {
      const monto = Number(pago.monto) || 0;
      if (pago.moneda === "USD") return acc + monto;
      return acc + monto / tasaValor;
    }, 0);

    const totalUsd = Number(pItem.total_usd) || 0;
    const saldoUsd = Math.max(
      0,
      Math.round((totalUsd - totalPagadoUsd) * 100) / 100,
    );

    return {
      id: String(pItem.id),
      numero_orden: Number(pItem.numero_orden),
      estado: pItem.estado as EstadoPedido,
      creado_en: String(pItem.creado_en),
      listo_en: pItem.listo_en ?? null,
      entregado_en: pItem.entregado_en ?? null,
      anulado: Boolean(pItem.anulado),
      total_usd: totalUsd,
      saldo_usd: saldoUsd,
      tasa_bs: tasaValor,
      clientes: clienteObj,
      items: rawItems,
    };
  });
}

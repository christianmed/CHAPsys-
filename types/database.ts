/**
 * types/database.ts — Definición canónica de contratos de Base de Datos y Relaciones Supabase.
 *
 * Elimina la necesidad de dobles casteos (`as unknown as`) proporcionando tipado
 * estricto de tablas, filas, relaciones compuestas y payloads de Supabase Realtime.
 */

import type { EstadoPedido } from "@/lib/pedidos/estados";

export type RolUsuario = "operativo" | "gerencial";
export type MonedaPago = "USD" | "Bs";

// -----------------------------------------------------------------------------
// Filas Base de PostgreSQL (Tables Rows)
// -----------------------------------------------------------------------------

export type ClienteRow = {
  id: string;
  nombre: string;
  telefono: string | null;
  notas: string | null;
  creado_en: string;
};

export type ServicioRow = {
  id: string;
  nombre: string;
  activo: boolean;
  orden: number;
  creado_en: string;
};

export type TasaCambioRow = {
  id: string;
  valor_bs_por_usd: number;
  vigente_desde: string;
  creado_en: string;
};

export type PedidoRow = {
  id: string;
  numero_orden: number;
  cliente_id: string;
  estado: EstadoPedido;
  total_usd: number;
  tasa_id: string;
  notas: string | null;
  anulado: boolean;
  motivo_cancelacion: string | null;
  creado_en: string;
  listo_en: string | null;
  entregado_en: string | null;
};

export type PedidoItemRow = {
  id: string;
  pedido_id: string;
  servicio_id: string;
  descripcion: string | null;
  dimensiones: string | null;
  acabados: string | null;
  cantidad: number;
  precio_usd: number;
  creado_en: string;
};

export type PagoRow = {
  id: string;
  pedido_id: string;
  monto: number;
  moneda: MonedaPago;
  referencia: string | null;
  tasa_id: string;
  creado_en: string;
};

export type AuditoriaRow = {
  id: string;
  entidad: string;
  entidad_id: string;
  accion: string;
  motivo: string | null;
  usuario_id: string | null;
  fecha: string;
};

export type PerfilRow = {
  id: string;
  usuario_id: string;
  rol: RolUsuario;
  creado_en: string;
};

// -----------------------------------------------------------------------------
// Tipos Compuestos y Relaciones (Joins de PostgREST)
// -----------------------------------------------------------------------------

export type ClienteResumen = Pick<ClienteRow, "id" | "nombre" | "telefono">;

export type PagoResumen = Pick<PagoRow, "id" | "monto" | "moneda" | "referencia" | "creado_en">;

export type PedidoItemConServicio = PedidoItemRow & {
  servicios?: Pick<ServicioRow, "id" | "nombre"> | null;
};

/**
 * Representa una orden con sus relaciones anidadas más comunes
 * (.select('*, clientes(...), pagos(...), pedido_items(...)'))
 */
export type PedidoConRelaciones = PedidoRow & {
  clientes: ClienteResumen | null;
  pagos?: PagoResumen[];
  pedido_items?: PedidoItemConServicio[];
  tasas_cambio?: Pick<TasaCambioRow, "id" | "valor_bs_por_usd"> | null;
};

/**
 * Consulta de orden en tablero de taller
 */
export type PedidoTallerQuery = PedidoRow & {
  clientes: Pick<ClienteRow, "nombre" | "telefono"> | null;
  pedido_items: Array<{
    id: string;
    descripcion: string | null;
    dimensiones: string | null;
    acabados: string | null;
    cantidad: number;
    precio_usd: number;
    servicios: Pick<ServicioRow, "nombre"> | null;
  }>;
  pagos: Array<{
    id: string;
    monto: number;
    moneda: string;
  }>;
};

/**
 * Consulta de órdenes para reportes de rotación
 */
export type PedidoRotacionQuery = Pick<
  PedidoRow,
  "id" | "numero_orden" | "total_usd" | "creado_en"
> & {
  pedido_items: Array<{
    id: string;
    cantidad: number;
    precio_usd: number;
    servicios: Pick<ServicioRow, "id" | "nombre"> | null;
  }>;
};

/**
 * Evento de auditoría con detalle de usuario opcional
 */
export type EventoAuditoriaCompleto = AuditoriaRow & {
  perfiles?: Pick<PerfilRow, "rol"> | null;
};

// -----------------------------------------------------------------------------
// Esquema Global para Cliente Supabase
// -----------------------------------------------------------------------------

export type Database = {
  public: {
    Tables: {
      clientes: {
        Row: ClienteRow;
        Insert: Omit<ClienteRow, "id" | "creado_en"> & { id?: string; creado_en?: string };
        Update: Partial<Omit<ClienteRow, "id">>;
        Relationships: [];
      };
      servicios: {
        Row: ServicioRow;
        Insert: Omit<ServicioRow, "id" | "creado_en"> & { id?: string; creado_en?: string };
        Update: Partial<Omit<ServicioRow, "id">>;
        Relationships: [];
      };
      tasas_cambio: {
        Row: TasaCambioRow;
        Insert: Omit<TasaCambioRow, "id" | "creado_en"> & { id?: string; creado_en?: string };
        Update: Partial<Omit<TasaCambioRow, "id">>;
        Relationships: [];
      };
      pedidos: {
        Row: PedidoRow;
        Insert: Omit<PedidoRow, "id" | "numero_orden" | "creado_en"> & {
          id?: string;
          numero_orden?: number;
          creado_en?: string;
        };
        Update: Partial<Omit<PedidoRow, "id" | "numero_orden">>;
        Relationships: [];
      };
      pedido_items: {
        Row: PedidoItemRow;
        Insert: Omit<PedidoItemRow, "id" | "creado_en"> & { id?: string; creado_en?: string };
        Update: Partial<Omit<PedidoItemRow, "id">>;
        Relationships: [];
      };
      pagos: {
        Row: PagoRow;
        Insert: Omit<PagoRow, "id" | "creado_en"> & { id?: string; creado_en?: string };
        Update: Partial<Omit<PagoRow, "id">>;
        Relationships: [];
      };
      auditoria: {
        Row: AuditoriaRow;
        Insert: Omit<AuditoriaRow, "id" | "fecha"> & { id?: string; fecha?: string };
        Update: Partial<Omit<AuditoriaRow, "id">>;
        Relationships: [];
      };
      perfiles: {
        Row: PerfilRow;
        Insert: Omit<PerfilRow, "id" | "creado_en"> & { id?: string; creado_en?: string };
        Update: Partial<Omit<PerfilRow, "id">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      siguiente_numero_orden: {
        Args: Record<string, never>;
        Returns: number;
      };
      crear_pedido_transaccional: {
        Args: {
          p_cliente_id: string;
          p_total_usd: number;
          p_tasa_id: string;
          p_notas: string | null;
          p_items: unknown[];
          p_abono?: unknown;
        };
        Returns: {
          ok: boolean;
          pedido_id: string;
          numero_orden: number;
          total_usd: number;
          abono_id: string | null;
        };
      };
      cobrar_y_entregar_transaccional: {
        Args: {
          p_pedido_id: string;
          p_monto: number;
          p_moneda: string;
          p_referencia?: string | null;
        };
        Returns: {
          ok: boolean;
          pago_id?: string;
          cliente_id: string;
          estado: string;
          saldo_restante: number;
          ya_entregado?: boolean;
          mensaje?: string;
        };
      };
    };
    Enums: {
      rol_usuario: RolUsuario;
      moneda_pago: MonedaPago;
      estado_pedido: EstadoPedido;
    };
    CompositeTypes: Record<string, never>;
  };
};

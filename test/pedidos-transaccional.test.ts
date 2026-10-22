import { describe, expect, it, vi, beforeEach } from "vitest";
import { cobrarYEntregarPedido, crearPedido } from "@/app/pedidos/actions";

// Mock de Supabase server
const mockRpc = vi.fn();
const mockGetUser = vi.fn();
const mockRevalidatePath = vi.fn();
const mockRedirect = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
    rpc: mockRpc,
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        lte: vi.fn(() => ({
          order: vi.fn(() => ({
            limit: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "tasa-1", valor_bs_por_usd: 40.0 },
              }),
            })),
          })),
        })),
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: { id: "tasa-1", valor_bs_por_usd: 40.0 },
          }),
        })),
        order: vi.fn(() => ({
          limit: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: "tasa-1", valor_bs_por_usd: 40.0 },
            }),
          })),
        })),
      })),
    })),
  })),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => mockRedirect(...args),
}));

describe("Acciones Transaccionales de Pedidos (H-1 y H-2 / Migración 0007)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123", email: "test@apsys.local" } },
    });
  });

  describe("cobrarYEntregarPedido (H-2: Concurrencia y Bloqueo FOR UPDATE)", () => {
    it("rechaza montos inválidos o no numéricos antes de invocar la BD", async () => {
      const resCero = await cobrarYEntregarPedido("ped-1", { monto: 0, moneda: "USD" });
      expect(resCero.ok).toBe(false);
      expect(resCero.error).toContain("El monto a cobrar debe ser un número mayor a 0.");

      const resNegativo = await cobrarYEntregarPedido("ped-1", { monto: -5, moneda: "USD" });
      expect(resNegativo.ok).toBe(false);
      expect(resNegativo.error).toContain("El monto a cobrar debe ser un número mayor a 0.");
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("invoca cobrar_y_entregar_transaccional con bloqueo pesimista FOR UPDATE", async () => {
      mockRpc.mockResolvedValueOnce({
        data: {
          ok: true,
          pago_id: "pago-999",
          cliente_id: "cli-123",
          estado: "entregado",
          saldo_restante: 0.0,
        },
        error: null,
      });

      const res = await cobrarYEntregarPedido("ped-1", {
        monto: 25.5,
        moneda: "USD",
        referencia: "Zelle Ref 4567",
      });

      expect(res.ok).toBe(true);
      expect(mockRpc).toHaveBeenCalledWith("cobrar_y_entregar_transaccional", {
        p_pedido_id: "ped-1",
        p_monto: 25.5,
        p_moneda: "USD",
        p_referencia: "Zelle Ref 4567",
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/pedidos");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/taller");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/clientes/cli-123");
    });

    it("maneja respuesta idempotente si el pedido ya fue entregado por clic concurrente", async () => {
      mockRpc.mockResolvedValueOnce({
        data: {
          ok: true,
          ya_entregado: true,
          cliente_id: "cli-123",
          mensaje: "El pedido ya fue cobrado y entregado previamente.",
        },
        error: null,
      });

      const res = await cobrarYEntregarPedido("ped-1", {
        monto: 25.5,
        moneda: "USD",
      });

      expect(res.ok).toBe(true);
      expect(mockRpc).toHaveBeenCalledTimes(1);
    });

    it("propaga el error si la función transaccional de PostgreSQL falla", async () => {
      mockRpc.mockResolvedValueOnce({
        data: null,
        error: { message: "El monto ingresado ($10.00) no cubre la totalidad del saldo pendiente ($20.00)." },
      });

      const res = await cobrarYEntregarPedido("ped-1", {
        monto: 10.0,
        moneda: "USD",
      });

      expect(res.ok).toBe(false);
      expect(res.error).toContain("no cubre la totalidad del saldo pendiente");
    });
  });

  describe("crearPedido (H-1: Transaccionalidad Atómica ACID)", () => {
    it("valida cliente e ítems obligatorios antes de llamar al RPC", async () => {
      const formData = new FormData();
      formData.set("cliente_id", "");
      formData.set("items", JSON.stringify([]));

      const res = await crearPedido({}, formData);
      expect(res.errores).toBeDefined();
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("delega la inserción atómica a crear_pedido_transaccional en PostgreSQL", async () => {
      mockRpc.mockResolvedValueOnce({
        data: {
          pedido_id: "ped-nuevo-1",
          numero_orden: 1008,
          total_usd: 50.0,
          abono_id: "pago-1",
        },
        error: null,
      });

      const formData = new FormData();
      formData.set("cliente_id", "11111111-1111-4111-8111-111111111111");
      formData.set("notas", "Instrucciones especiales de corte");
      formData.set(
        "items_json",
        JSON.stringify([
          {
            servicio_id: "22222222-2222-4222-8222-222222222222",
            descripcion: "Pendón 1x1",
            dimensiones: "100x100 cm",
            acabados: "Ojales",
            cantidad: 2,
            precio_usd: 25.0,
          },
        ]),
      );
      formData.set("abono_monto", "50.0");
      formData.set("abono_moneda", "USD");
      formData.set("abono_referencia", "Efectivo USD");

      // redirect lanzará excepción en el mock
      mockRedirect.mockImplementationOnce(() => {
        throw new Error("NEXT_REDIRECT");
      });

      await expect(crearPedido({}, formData)).rejects.toThrow("NEXT_REDIRECT");

      expect(mockRpc).toHaveBeenCalledWith("crear_pedido_transaccional", {
        p_cliente_id: "11111111-1111-4111-8111-111111111111",
        p_total_usd: 50.0,
        p_tasa_id: "tasa-1",
        p_notas: "Instrucciones especiales de corte",
        p_items: [
          {
            servicio_id: "22222222-2222-4222-8222-222222222222",
            descripcion: "Pendón 1x1",
            dimensiones: "100x100 cm",
            acabados: "Ojales",
            cantidad: 2,
            precio_usd: 25.0,
          },
        ],
        p_abono: {
          monto: 50.0,
          moneda: "USD",
          referencia: "Efectivo USD",
        },
      });

      expect(mockRevalidatePath).toHaveBeenCalledWith("/pedidos");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/taller");
      expect(mockRedirect).toHaveBeenCalledWith("/pedidos");
    });
  });
});

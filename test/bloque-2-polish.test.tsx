import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { PedidoDetalleVivo } from "@/app/pedidos/pedido-detalle-vivo";
import { PedidosDirectorioView } from "@/app/pedidos/pedidos-directorio-view";
import { ClientesDirectorioView } from "@/app/clientes/clientes-directorio-view";
import { ServicioForm } from "@/app/servicios/servicio-form";
import { PlantillaEditor } from "@/app/plantillas/plantilla-editor";
import { TallerTablero } from "@/app/taller/taller-tablero";
import { PedidoForm } from "@/app/pedidos/pedido-form";
import { CustomSelect } from "@/components/ui/custom-select";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/pedidos",
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    channel: () => ({
      on: () => ({
        subscribe: () => ({}),
      }),
    }),
    removeChannel: () => {},
  }),
}));

vi.mock("@/app/pedidos/actions", () => ({
  consultarAuditoriaPedido: vi.fn().mockResolvedValue([]),
  anularPedidoConAuditoria: vi.fn().mockResolvedValue({ ok: true }),
  cambiarEstadoPedido: vi.fn().mockResolvedValue({ ok: true }),
  crearPedido: vi.fn().mockResolvedValue({}),
}));

vi.mock("@/app/clientes/actions", () => ({
  actualizarClienteRapido: vi.fn().mockResolvedValue({ ok: true }),
}));

vi.mock("@/app/servicios/actions", () => ({
  crearServicio: vi.fn().mockResolvedValue({}),
  actualizarServicio: vi.fn().mockResolvedValue({}),
  eliminarServicio: vi.fn().mockResolvedValue({ ok: true }),
}));

vi.mock("@/app/plantillas/actions", () => ({
  guardarPlantilla: vi.fn().mockResolvedValue({ ok: true }),
}));

describe("Bloque 2D — Consistencia Visual, Moneda Half-Up y Limpieza Editorial", () => {
  it("PedidoDetalleVivo renderiza mini-KPIs financieros con formato contable Bs. y USD", () => {
    render(
      <PedidoDetalleVivo
        rolUsuario="gerencial"
        pedido={{
          id: "ped-1",
          numero_orden: 1013,
          estado: "recibido",
          total_usd: 100.5,
          creado_en: "2026-12-01T15:00:00Z",
          anulado: false,
          motivo_anulacion: null,
          clientes: { nombre: "Imprenta Demo", telefono: "04141234567" },
          tasas_cambio: { valor_bs_por_usd: 36.125 },
          pagos: [{ monto: 50, moneda: "USD" }],
          pedido_items: [
            {
              id: "item-1",
              cantidad: 2,
              precio_usd: 50.25,
              descripcion: "Impresión alta resolución",
              dimensiones: "100x50cm",
              acabados: "Ojetes",
              servicios: { nombre: "Pendón" },
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("Total Orden")).toBeInTheDocument();
    expect(screen.getByText("Total Abonado")).toBeInTheDocument();
    expect(screen.getByText("Saldo Pendiente")).toBeInTheDocument();
    expect(screen.getByText("$100.50 USD")).toBeInTheDocument();
    expect(screen.getByText("Bs. 3.630,56")).toBeInTheDocument();
    expect(screen.getByText(/Resta Bs\. 1\.824,31/)).toBeInTheDocument();
  });

  it("PedidosDirectorioView elimina clases violetas de IA en la pestaña Entregados", () => {
    const { container } = render(
      <PedidosDirectorioView
        q=""
        rolUsuario="mostrador"
        cursorActivo={null}
        siguienteCursor={null}
        pedidos={[
          {
            id: "ped-2",
            numero_orden: 1014,
            estado: "entregado",
            total_usd: 25,
            creado_en: "2026-12-01T15:00:00Z",
            anulado: false,
            motivo_anulacion: null,
            clientes: { nombre: "Cliente Uno", telefono: "04140000000" },
            pagos: [{ monto: 25, moneda: "USD" }],
            tasas_cambio: { valor_bs_por_usd: 40 },
            pedido_items: [],
          },
        ]}
      />,
    );

    expect(screen.getByRole("tab", { name: /entregados/i })).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(/bg-violet-|#bb9af7/);
  });

  it("ClientesDirectorioView evita avatar azul saturado y traduce estados técnicos de pedidos", () => {
    const { container } = render(
      <ClientesDirectorioView
        q=""
        clientes={[
          {
            id: "cli-1",
            nombre: "Inversiones Gráficas C.A.",
            telefono: "04149998877",
            notas: "Cliente frecuente",
            creado_en: "2026-11-15T10:00:00Z",
            pedidos: [
              {
                id: "ped-10",
                numero_orden: 1010,
                total_usd: 150,
                anulado: false,
                estado: "en_produccion",
              },
            ],
          },
        ]}
      />,
    );

    expect(container.innerHTML).not.toContain("bg-blue-600");
    expect(screen.getByText("En Producción")).toBeInTheDocument();
    expect(screen.queryByText("en_produccion")).toBeNull();
    expect(screen.getAllByText("$150.00").length).toBeGreaterThan(0);
  });

  it("ServicioForm diferencia la etiqueta del botón principal entre crear y editar", () => {
    const { unmount } = render(<ServicioForm modo="crear" />);
    expect(
      screen.getByRole("button", { name: /registrar servicio/i }),
    ).toBeInTheDocument();
    unmount();

    render(
      <ServicioForm
        modo="editar"
        pedidosAsociados={0}
        servicio={{ id: "srv-1", nombre: "Vinil", orden: 1, activo: true }}
      />,
    );
    expect(
      screen.getByRole("button", { name: /guardar cambios/i }),
    ).toBeInTheDocument();
  });

  it("PlantillaEditor oculta IDs de desarrollo y renderiza negritas reales en la vista previa", () => {
    const { container } = render(
      <PlantillaEditor
        rolUsuario="gerencial"
        plantillasIniciales={{
          aviso_retiro: "Hola *{nombre}*, tu orden *#{orden}* está lista.",
          recordatorio: "Recordatorio para *{nombre}*.",
        }}
      />,
    );

    expect(screen.getByRole("tab", { name: "Aviso de Retiro" })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Recordatorio de 48–72 h" }),
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\(T-015\)|\(T-016\)/);

    const strongNodes = Array.from(container.querySelectorAll("strong")).map(
      (n) => n.textContent,
    );
    expect(strongNodes.length).toBeGreaterThanOrEqual(2);
    expect(container.textContent).not.toContain("*#1042*");
  });

  it("TallerTablero aplica dark:hover:text-[#f8fafc] en los botones de retroceso y reapertura", () => {
    render(
      <TallerTablero
        rolUsuario="operativo"
        pedidosIniciales={[
          {
            id: "ped-ep",
            numero_orden: 1005,
            estado: "en_produccion",
            creado_en: "2026-12-01T15:00:00Z",
            listo_en: null,
            entregado_en: null,
            anulado: false,
            items: [],
          },
          {
            id: "ped-ls",
            numero_orden: 1008,
            estado: "listo",
            creado_en: "2026-12-01T15:00:00Z",
            listo_en: "2026-12-01T16:00:00Z",
            entregado_en: null,
            anulado: false,
            items: [],
          },
        ]}
      />,
    );

    const btnRevertir = screen.getByRole("button", {
      name: /revertir a recibido/i,
    });
    const btnReabrir = screen.getByRole("button", {
      name: /reabrir a taller/i,
    });

    expect(btnRevertir.className).toContain("dark:hover:text-[#f8fafc]");
    expect(btnReabrir.className).toContain("dark:hover:text-[#f8fafc]");
  });

  it("PedidoForm unifica la altura h-11 (44px) en selectores de Cliente y Servicio igual que los inputs", () => {
    render(
      <PedidoForm
        clientes={[{ id: "cli-1", nombre: "Christian", telefono: "04141234567" }]}
        servicios={[{ id: "srv-1", nombre: "Pendones" }]}
        tasaCambio={934.3}
      />,
    );

    const triggerCliente = screen.getByRole("button", {
      name: /-- seleccionar cliente --/i,
    });
    const triggerServicio = screen.getByRole("button", {
      name: /-- seleccionar servicio --/i,
    });

    expect(triggerCliente.className).toContain("h-11");
    expect(triggerServicio.className).toContain("h-11");
  });

  it("CustomSelect variant='header' estandariza altura h-9 (36px) alineada con buscadores de barra", () => {
    render(
      <CustomSelect
        variant="header"
        aria-label="Ordenar por"
        value="a"
        options={[{ value: "a", label: "Mayor deuda" }]}
      />,
    );

    const trigger = screen.getByRole("button", { name: /ordenar por/i });
    expect(trigger.className).toContain("h-9");
    expect(trigger.className).toContain("w-full");
    expect(trigger.className).not.toContain("max-w-[160px]");
  });
});

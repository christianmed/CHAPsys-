import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { CommandPalette } from "@/components/shell/command-palette";
import { PedidoForm } from "@/app/pedidos/pedido-form";
import { ServiciosDirectorioView } from "@/app/servicios/servicios-directorio-view";
import { RecordatoriosPanel } from "@/app/recordatorios/recordatorios-panel";
import { CuentasCobrarView } from "@/app/cuentas-por-cobrar/cuentas-view";
import { TasasHistorialCard } from "@/app/tasas/tasas-historial-card";
import type { PedidoListoRecordatorio } from "@/lib/notificaciones/recordatorios";
import type {
  CuentaPorCobrar,
  ResumenCuentasPorCobrar,
} from "@/lib/cobranzas/cuentas-por-cobrar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/servicios",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/app/pedidos/actions", () => ({
  crearPedido: vi.fn(async () => ({})),
  registrarAbonoPedido: vi.fn(async () => ({ ok: true })),
  cambiarEstadoPedido: vi.fn(async () => ({ ok: true })),
}));

vi.mock("@/app/clientes/actions", () => ({
  crearClienteRapido: vi.fn(async () => ({
    ok: true,
    cliente: {
      id: "cli-new",
      nombre: "Cliente Express C.A.",
      telefono: "04141112233",
      notas: null,
    },
  })),
}));

vi.mock("@/app/servicios/actions", () => ({
  crearServicio: vi.fn(async () => ({})),
  actualizarServicio: vi.fn(async () => ({})),
  actualizarServicioRapido: vi.fn(async () => ({
    ok: true,
    servicio: { id: "srv-1", nombre: "Pendones XL", orden: 1, activo: true },
  })),
  eliminarServicio: vi.fn(async () => ({ ok: true })),
}));

function ToastTriggerDemo({ onUndo }: { onUndo: () => void }) {
  const { toast } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        toast({
          variant: "success",
          title: "Estado actualizado",
          description: "#ORD-1010 → Listo",
          action: { label: "Deshacer", onClick: onUndo },
        })
      }
    >
      Lanzar toast
    </button>
  );
}

const RECORDATORIOS_MOCK: PedidoListoRecordatorio[] = [
  {
    id: "rec-1",
    numeroOrden: 1007,
    nombreCliente: "Christian Méndez",
    telefono: "04242771134",
    horasTranscurridas: 80,
    totalUsd: 50,
    saldoUsd: 10,
    tasaBsPorUsd: 40,
    items: [
      {
        servicioNombre: "Microperforado",
        cantidad: 2,
        dimensiones: "1.20 x 0.80 m",
        acabados: "Corte recto",
      },
    ],
  },
  {
    id: "rec-2",
    numeroOrden: 1008,
    nombreCliente: "Carla Torres",
    telefono: "04241283791",
    horasTranscurridas: 52,
    totalUsd: 25,
    saldoUsd: 0,
    tasaBsPorUsd: 40,
    items: [],
  },
];

const CUENTA_MOCK: CuentaPorCobrar = {
  pedido_id: "ped-cxc-1",
  numero_orden: "1021",
  cliente_id: "cli-1",
  cliente_nombre: "Inversiones Gráficas C.A.",
  cliente_telefono: "04141234567",
  estado: "listo",
  creado_en: "2026-10-20T12:00:00Z",
  dias_antiguedad: 18,
  tramo: "16_a_30",
  total_usd: 150,
  total_pagado_usd: 50,
  saldo_usd: 100,
  saldo_bs: 4000,
  tasa_valor: 40,
};

const RESUMEN_CXC_MOCK: ResumenCuentasPorCobrar = {
  total_pedidos_con_deuda: 1,
  total_clientes_deudores: 1,
  total_por_cobrar_usd: 100,
  total_por_cobrar_bs: 4000,
  tramos: {
    "0_a_7": { cantidad: 0, monto_usd: 0, porcentaje_del_total: 0 },
    "8_a_15": { cantidad: 0, monto_usd: 0, porcentaje_del_total: 0 },
    "16_a_30": { cantidad: 1, monto_usd: 100, porcentaje_del_total: 100 },
    mas_de_30: { cantidad: 0, monto_usd: 0, porcentaje_del_total: 0 },
  },
};

describe("Bloque 3 — Primitivas Canónicas, Master-Detail 5:7 y Flujos P0", () => {
  it("Button soporta isLoading con aria-busy y deshabilitación segura", () => {
    render(
      <Button variant="primary" isLoading>
        Guardando orden
      </Button>,
    );
    const btn = screen.getByRole("button", { name: /guardando orden/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("Input conecta mensaje de error vía aria-invalid, aria-describedby y role='alert'", () => {
    render(<Input aria-label="Nombre" error="El nombre es obligatorio." />);
    const input = screen.getByLabelText("Nombre");
    const alerta = screen.getByRole("alert");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(alerta).toHaveTextContent("El nombre es obligatorio.");
    expect(input.getAttribute("aria-describedby")).toBe(alerta.getAttribute("id"));
  });

  it("KpiStrip renderiza tira plana con hairlines sin cajas anidadas", () => {
    const { container } = render(
      <KpiStrip
        columns={3}
        items={[
          { title: "Total", value: "$100.00" },
          { title: "Abonado", value: "$40.00", variant: "success" },
          { title: "Saldo", value: "$60.00", variant: "danger" },
        ]}
      />,
    );

    expect(screen.getByText("$100.00")).toBeInTheDocument();
    expect(screen.getByText("$60.00")).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain("divide-x");
  });

  it("ToastProvider dispara notificaciones con acción interactiva de Deshacer", () => {
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <ToastTriggerDemo onUndo={onUndo} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /lanzar toast/i }));
    expect(screen.getByText("Estado actualizado")).toBeInTheDocument();

    const btnDeshacer = screen.getByRole("button", { name: /deshacer/i });
    fireEvent.click(btnDeshacer);
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it("CommandPalette oculta rutas gerenciales para el perfil operativo", () => {
    render(<CommandPalette usuarioRol="operativo" />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByText(/dashboard de ingresos/i)).toBeNull();
    expect(screen.queryByText(/cuentas por cobrar/i)).toBeNull();
    expect(screen.getByText(/tablero de taller/i)).toBeInTheDocument();
  });

  it("PedidoForm preselecciona clienteInicialId y abre Modal de Cliente Rápido sin salir", () => {
    render(
      <PedidoForm
        clientes={[
          { id: "cli-1", nombre: "Christian", telefono: "04141234567" },
          { id: "cli-2", nombre: "María", telefono: "04129998877" },
        ]}
        servicios={[{ id: "srv-1", nombre: "Pendones" }]}
        tasaCambio={40}
        clienteInicialId="cli-2"
      />,
    );

    expect(screen.getByText(/maría/i)).toBeInTheDocument();

    const btnNuevoCliente = screen.getByRole("button", {
      name: /nuevo cliente/i,
    });
    fireEvent.click(btnNuevoCliente);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/registrar nuevo cliente/i)).toBeInTheDocument();
  });

  it("ServiciosDirectorioView opera en Master-Detail 5:7 y usa Modal canónico para borrado seguro", () => {
    const { container } = render(
      <ServiciosDirectorioView
        esGerencial
        serviciosIniciales={[
          {
            id: "srv-1",
            nombre: "Pendones",
            orden: 1,
            activo: true,
            pedidosAsociados: 4,
          },
          {
            id: "srv-2",
            nombre: "Calcomanías",
            orden: 2,
            activo: false,
            pedidosAsociados: 0,
          },
        ]}
      />,
    );

    expect(container.querySelector(".lg\\:col-span-5")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-7")).not.toBeNull();

    // Seleccionar servicio sin pedidos vinculados
    fireEvent.click(screen.getByRole("button", { name: /calcomanías/i }));

    // Al pulsar eliminar se abre el Modal canónico (no window.confirm)
    const btnEliminar = screen.getByRole("button", {
      name: /eliminar servicio definitivamente/i,
    });
    fireEvent.click(btnEliminar);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/eliminar servicio del catálogo/i),
    ).toBeInTheDocument();
  });

  it("RecordatoriosPanel opera en Master-Detail 5:7 con vista previa WhatsApp y piezas almacenadas", () => {
    const { container } = render(
      <RecordatoriosPanel pedidosIniciales={RECORDATORIOS_MOCK} />,
    );

    expect(container.querySelector(".lg\\:col-span-5")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-7")).not.toBeNull();
    expect(screen.getByTestId("recordatorio-item-1007")).toBeInTheDocument();
    expect(screen.getByText(/microperforado/i)).toBeInTheDocument();
    expect(
      screen.getByText(/vista previa del recordatorio whatsapp/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("btn-recordatorio-1007")).toHaveAttribute(
      "target",
      "_blank",
    );
  });

  it("CuentasCobrarView unifica el filtro Aging sin tabs duplicados y permite abrir modal de abono inline", () => {
    render(
      <CuentasCobrarView
        cuentasIniciales={[CUENTA_MOCK]}
        resumenInicial={RESUMEN_CXC_MOCK}
      />,
    );

    // No debe existir un tablist duplicado debajo del Aging card
    expect(screen.queryByRole("tablist")).toBeNull();

    // Botón inline de abono abre el modal sin salir de la página
    fireEvent.click(screen.getByRole("button", { name: /registrar abono/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("TasasHistorialCard colapsa registros históricos a 10 por defecto y permite expandirlos", () => {
    const filas = Array.from({ length: 14 }, (_, idx) => ({
      id: `t-${idx}`,
      valorFormateado: (40 + idx).toFixed(4),
      vigenteDesdeFormateado: `0${(idx % 9) + 1} oct 2026`,
      estadoVariante: (idx === 0 ? "success" : "neutral") as
        | "success"
        | "neutral",
      etiquetaEstado: idx === 0 ? "Vigente" : "Histórica",
    }));

    render(<TasasHistorialCard filas={filas} limiteInicial={10} />);

    expect(screen.getByText(/mostrando 10 de 14 vigencias/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /ver los 14 registros históricos/i }),
    );
    expect(screen.getByText(/mostrando 14 de 14 vigencias/i)).toBeInTheDocument();
  });
});

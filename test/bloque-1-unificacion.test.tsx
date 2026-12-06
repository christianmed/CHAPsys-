import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { CuentasCobrarView } from "@/app/cuentas-por-cobrar/cuentas-view";
import { HistorialClienteView } from "@/app/clientes/[id]/historial-cliente-view";
import type {
  CuentaPorCobrar,
  ResumenCuentasPorCobrar,
} from "@/lib/cobranzas/cuentas-por-cobrar";
import type { MetricasCliente } from "@/lib/clientes/historial";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/cuentas-por-cobrar",
}));

const CUENTA_MOCK: CuentaPorCobrar = {
  pedido_id: "ped-uuid-1",
  numero_orden: "1013",
  cliente_id: "cli-uuid-1",
  cliente_nombre: "Inversiones Prueba C.A.",
  cliente_telefono: "04141234567",
  estado: "listo",
  creado_en: "2026-10-20T12:00:00Z",
  dias_antiguedad: 4,
  tramo: "0_a_7",
  total_usd: 100,
  total_pagado_usd: 40,
  saldo_usd: 60,
  saldo_bs: 2400,
  tasa_valor: 40,
};

const RESUMEN_MOCK: ResumenCuentasPorCobrar = {
  total_pedidos_con_deuda: 2,
  total_clientes_deudores: 2,
  total_por_cobrar_usd: 160,
  total_por_cobrar_bs: 6400,
  tramos: {
    "0_a_7": { cantidad: 2, monto_usd: 160, porcentaje_del_total: 100 },
    "8_a_15": { cantidad: 0, monto_usd: 0, porcentaje_del_total: 0 },
    "16_a_30": { cantidad: 0, monto_usd: 0, porcentaje_del_total: 0 },
    mas_de_30: { cantidad: 0, monto_usd: 0, porcentaje_del_total: 0 },
  },
};

const METRICAS_MOCK: MetricasCliente = {
  total_pedidos_activos: 1,
  total_pedidos_anulados: 0,
  total_gastado_usd: 100,
  total_pagado_usd: 40,
  saldo_pendiente_usd: 60,
  ticket_promedio_usd: 100,
  fecha_primera_compra: "2026-10-20T12:00:00Z",
  fecha_ultima_compra: "2026-10-20T12:00:00Z",
  dias_desde_ultima_compra: 2,
  frecuencia_dias_promedio: null,
  clasificacion: "Nuevo",
  historial_pedidos: [
    {
      pedido_id: "ped-uuid-1",
      numero_orden: "1013",
      creado_en: "2026-10-20T12:00:00Z",
      estado: "listo",
      anulado: false,
      total_usd: 100,
      total_pagado_usd: 40,
      saldo_usd: 60,
      saldo_bs: 2400,
      items_count: 1,
    },
  ],
};

describe("Bloque 1 — Unificación Visual, Contraste y Enlaces Seguros", () => {
  it("Button variant='primary' usa contraste invertido nítido en modo oscuro", () => {
    render(<Button variant="primary">Registrar servicio</Button>);
    const btn = screen.getByRole("button", { name: "Registrar servicio" });
    expect(btn.className).toContain("dark:bg-[#f8fafc]");
    expect(btn.className).toContain("dark:text-[#16161e]");
  });

  it("KpiCard aplica tabular-nums, conserva truncate y ajusta escala compacta móvil", () => {
    render(<KpiCard title="Activas en Taller" value="6" />);
    const valueEl = screen.getByText("6");
    const titleEl = screen.getByText("Activas en Taller");
    expect(valueEl.className).toContain("tabular-nums");
    expect(valueEl.className).toContain("truncate");
    expect(titleEl.className).toContain("truncate");
    expect(titleEl.className).toContain("text-[10px]");
  });

  it("Tabs variant='segmented' usa flex-wrap en móvil y size='md' comparte altura estándar (h-8)", () => {
    render(
      <Tabs
        variant="segmented"
        size="md"
        activeKey="todos"
        onChange={() => {}}
        items={[
          { key: "todos", label: "Todos" },
          { key: "listo", label: "Listos" },
        ]}
      />,
    );
    const tablist = screen.getByRole("tablist");
    const firstTab = screen.getByRole("tab", { name: "Todos" });
    expect(tablist.className).toContain("flex-wrap");
    expect(firstTab.className).toContain("h-8");
  });

  it("CuentasCobrarView corrige tilde en 'órdenes activas', evita enlaces 404 /pedidos/[id] y ofrece Master-Detail 5:7 con abono inline", () => {
    const { container } = render(
      <CuentasCobrarView
        cuentasIniciales={[CUENTA_MOCK]}
        resumenInicial={RESUMEN_MOCK}
      />,
    );

    expect(screen.getByText("En 2 órdenes activas")).toBeInTheDocument();

    const links = Array.from(container.querySelectorAll("a"));
    const brokenPedidoLinks = links.filter((a) =>
      /^\/pedidos\/ped-uuid-1$/.test(a.getAttribute("href") ?? ""),
    );
    expect(brokenPedidoLinks).toHaveLength(0);

    const safePedidoLinks = links.filter(
      (a) => a.getAttribute("href") === "/pedidos?q=1013",
    );
    expect(safePedidoLinks.length).toBeGreaterThanOrEqual(1);

    // Master-Detail 5:7 + botón directo para registrar abono inline
    expect(container.querySelector(".lg\\:col-span-5")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-7")).not.toBeNull();
    expect(
      screen.getByRole("button", { name: /registrar abono/i }),
    ).toBeInTheDocument();
  });

  it("HistorialClienteView enlaza órdenes a /pedidos?q=... en lugar de /pedidos/[id]", () => {
    const { container } = render(
      <HistorialClienteView
        clienteId="cli-uuid-1"
        clienteNombre="Inversiones Prueba C.A."
        clienteTelefono="04141234567"
        metricas={METRICAS_MOCK}
      />,
    );

    const links = Array.from(container.querySelectorAll("a"));
    const brokenLinks = links.filter((a) =>
      /^\/pedidos\/ped-uuid-1$/.test(a.getAttribute("href") ?? ""),
    );
    expect(brokenLinks).toHaveLength(0);

    const safeLink = links.find(
      (a) => a.getAttribute("href") === "/pedidos?q=1013",
    );
    expect(safeLink).toBeDefined();
  });
});

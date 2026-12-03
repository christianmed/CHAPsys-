import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { Package } from "lucide-react";
import {
  formatearMonedaBs,
  formatearMonedaUSD,
  redondearMonedaHalfUp,
} from "@/lib/moneda";
import { EmptyState } from "@/components/ui/empty-state";
import { AccesoGerencialCard } from "@/components/shell/acceso-gerencial-card";
import { AuditoriaModal } from "@/app/pedidos/auditoria-modal";
import { AnularPedidoModal } from "@/app/pedidos/anular-pedido-modal";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/app/pedidos/actions", () => ({
  consultarAuditoriaPedido: vi.fn().mockResolvedValue([]),
  anularPedidoConAuditoria: vi.fn().mockResolvedValue({ ok: true }),
  cambiarEstadoPedido: vi.fn().mockResolvedValue({ ok: true }),
}));

describe("Bloque 2A — Moneda Half-Up, Primitivas Compartidas y Modales", () => {
  it("redondearMonedaHalfUp redondea correctamente hacia arriba a exactamente 2 decimales", () => {
    expect(redondearMonedaHalfUp(1.005)).toBe(1.01);
    expect(redondearMonedaHalfUp(12.345)).toBe(12.35);
    expect(redondearMonedaHalfUp(12.344)).toBe(12.34);
    expect(redondearMonedaHalfUp(Number.NaN)).toBe(0);
  });

  it("formatearMonedaBs y formatearMonedaUSD aplican formato contable uniforme con 2 decimales", () => {
    expect(formatearMonedaBs(35071.9)).toBe("Bs. 35.071,90");
    expect(formatearMonedaBs(100.005)).toBe("Bs. 100,01");
    expect(formatearMonedaUSD(1250.5)).toBe("$1,250.50");
  });

  it("EmptyState renderiza icono, título, descripción y acción opcional", () => {
    render(
      <EmptyState
        icon={Package}
        title="Sin registros"
        description="Agrega tu primer elemento para comenzar."
        actionLabel="Crear elemento"
        actionHref="/servicios/nuevo"
      />,
    );

    expect(screen.getByText("Sin registros")).toBeInTheDocument();
    expect(screen.getByText("Agrega tu primer elemento para comenzar.")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /crear elemento/i });
    expect(link).toHaveAttribute("href", "/servicios/nuevo");
  });

  it("AccesoGerencialCard renderiza restricción uniforme con enlace a /pedidos", () => {
    render(
      <AccesoGerencialCard descripcion="Requiere perfil gerencial para ver reportes." />,
    );

    expect(screen.getByText("Acceso Reservado a Gerencia")).toBeInTheDocument();
    expect(screen.getByText(/Requiere perfil gerencial/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /volver a pedidos/i })).toHaveAttribute(
      "href",
      "/pedidos",
    );
  });

  it("AuditoriaModal y AnularPedidoModal usan Modal accesible con cierre por Escape", () => {
    render(
      <div>
        <AuditoriaModal pedidoId="ped-1" numeroOrden={1001} />
        <AnularPedidoModal pedidoId="ped-1" numeroOrden={1001} />
      </div>,
    );

    // Abrir AuditoriaModal
    fireEvent.click(screen.getByRole("button", { name: /auditoría/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    // Abrir AnularPedidoModal
    fireEvent.click(screen.getByRole("button", { name: /anular/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import React from "react";
import {
  ClientesDirectorioView,
  type ClienteItem,
} from "@/app/clientes/clientes-directorio-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

const CLIENTES_MOCK: ClienteItem[] = [
  {
    id: "cli-1",
    nombre: "Inversiones Gráficas C.A.",
    telefono: "04141234567",
    notas: "Cliente VIP de pendones y vallas",
    creado_en: "2026-10-15T10:00:00Z",
    pedidos: [
      {
        id: "ped-1",
        numero_orden: 1001,
        total_usd: 120.0,
        anulado: false,
        estado: "listo",
        creado_en: "2026-10-15T10:30:00Z",
      },
      {
        id: "ped-2",
        numero_orden: 1002,
        total_usd: 80.0,
        anulado: false,
        estado: "en_produccion",
        creado_en: "2026-10-16T11:00:00Z",
      },
    ],
  },
  {
    id: "cli-2",
    nombre: "Distribuidora Los Andes",
    telefono: "04249876543",
    notas: null,
    creado_en: "2026-10-18T14:00:00Z",
    pedidos: [],
  },
];

describe("ClientesDirectorioView", () => {
  it("renderiza la vista inicial de tabla con clientes y métricas", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    expect(screen.getByText("Inversiones Gráficas C.A.")).toBeInTheDocument();
    expect(screen.getByText("Distribuidora Los Andes")).toBeInTheDocument();
    expect(screen.getByText("$200.00")).toBeInTheDocument();
    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(screen.getByText("2 órdenes")).toBeInTheDocument();
    expect(screen.getByText("0 órdenes")).toBeInTheDocument();
  });

  it("permite conmutar a la vista de Cuadrícula", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    const botonCuadricula = screen.getByRole("tab", { name: /cuadrícula/i });
    fireEvent.click(botonCuadricula);

    expect(botonCuadricula).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Inversiones Gráficas C.A.")).toBeInTheDocument();
    expect(screen.getByText("Cliente VIP de pendones y vallas")).toBeInTheDocument();
  });

  it("permite conmutar a la Vista Dividida y seleccionar contactos", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    const botonDividida = screen.getByRole("tab", { name: /vista dividida/i });
    fireEvent.click(botonDividida);

    expect(botonDividida).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Ficha Completa")).toBeInTheDocument();
    expect(screen.getByText("Ticket Prom.")).toBeInTheDocument();

    // Cambiar al segundo cliente
    const botonSegundoCliente = screen.getAllByRole("button", {
      name: /distribuidora los andes/i,
    })[0];
    fireEvent.click(botonSegundoCliente);

    expect(
      screen.getByText("Este cliente aún no registra órdenes de trabajo."),
    ).toBeInTheDocument();
  });
});

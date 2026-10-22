import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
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
  beforeEach(() => {
    localStorage.clear();
  });

  it("renderiza la vista dividida definitiva con lista de contactos y panel de inspección", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    // Ambos clientes están en la lista de selección
    expect(screen.getAllByText("Inversiones Gráficas C.A.").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Distribuidora Los Andes")).toBeInTheDocument();

    // Panel de detalle muestra métricas y acción Nueva Orden
    expect(screen.getByText("Ticket Prom.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /nueva orden/i })).toBeInTheDocument();

    // No debe haber botón redundante de Ficha Completa
    expect(screen.queryByRole("link", { name: /ficha completa/i })).not.toBeInTheDocument();
  });

  it("renderiza el botón y enlace de comanda técnica en cada orden de trabajo", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    // Verifica que existan enlaces a comanda para las órdenes del cliente
    const enlacesComanda = screen.getAllByRole("link", { name: /comanda/i });
    expect(enlacesComanda.length).toBe(2);
    expect(enlacesComanda[0]).toHaveAttribute("href", "/comanda/ped-1?volver=/clientes");
    expect(enlacesComanda[1]).toHaveAttribute("href", "/comanda/ped-2?volver=/clientes");
  });

  it("permite seleccionar un contacto y conmuta pestañas internas", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    // Cambiar al segundo cliente
    const botonSegundoCliente = screen.getAllByRole("button", {
      name: /distribuidora los andes/i,
    })[0];
    fireEvent.click(botonSegundoCliente);

    expect(
      screen.getByText("Este cliente aún no registra órdenes de trabajo."),
    ).toBeInTheDocument();

    // Conmutar a la pestaña de edición de datos
    const tabEdicion = screen.getByRole("tab", { name: /editar datos y notas/i });
    fireEvent.click(tabEdicion);

    expect(screen.getByText("Nombre Completo o Razón Social")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Distribuidora Los Andes")).toBeInTheDocument();
  });

  it("permite regresar a la lista de contactos en navegación móvil", () => {
    render(<ClientesDirectorioView clientes={CLIENTES_MOCK} q="" />);

    // Tocar un cliente en la lista para abrir detalle en móvil
    const botonCliente = screen.getAllByRole("button", {
      name: /inversiones gráficas/i,
    })[0];
    fireEvent.click(botonCliente);

    // Debe mostrarse el botón táctil de retorno móvil
    const botonVolver = screen.getByRole("button", {
      name: /volver a lista de contactos/i,
    });
    expect(botonVolver).toBeInTheDocument();

    // Al pulsarlo, se regresa a la lista
    fireEvent.click(botonVolver);
    expect(screen.getByText(/contactos \(2\)/i)).toBeInTheDocument();
  });
});

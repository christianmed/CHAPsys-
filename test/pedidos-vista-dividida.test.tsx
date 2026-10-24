import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import React from "react";
import { PedidosDirectorioView } from "@/app/pedidos/pedidos-directorio-view";
import { type PedidoDirectorioItem } from "@/app/pedidos/pedido-detalle-vivo";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

const PEDIDOS_MOCK: PedidoDirectorioItem[] = [
  {
    id: "ped-1",
    numero_orden: 1001,
    estado: "recibido",
    total_usd: 150.0,
    creado_en: "2026-10-20T10:00:00Z",
    anulado: false,
    motivo_anulacion: null,
    clientes: {
      nombre: "Corporación Gráfica 3000",
      telefono: "04121112233",
    },
    pagos: [
      { monto: 50.0, moneda: "USD" },
    ],
    tasas_cambio: {
      valor_bs_por_usd: 40.0,
    },
    pedido_items: [
      {
        id: "item-1",
        cantidad: 2,
        precio_usd: 150.0,
        descripcion: "Lona brillante 13oz",
        dimensiones: "2.00 x 1.50 m (3.00 m²)",
        acabados: "Ojetes cada 50cm",
        servicios: {
          id: "srv-1",
          nombre: "Pendones",
        },
      },
    ],
  },
  {
    id: "ped-2",
    numero_orden: 1002,
    estado: "listo",
    total_usd: 80.0,
    creado_en: "2026-10-21T14:30:00Z",
    anulado: false,
    motivo_anulacion: null,
    clientes: {
      nombre: "Farmacia San Rafael",
      telefono: "04149998877",
    },
    pagos: [
      { monto: 80.0, moneda: "USD" },
    ],
    tasas_cambio: {
      valor_bs_por_usd: 40.0,
    },
    pedido_items: [
      {
        id: "item-2",
        cantidad: 1,
        precio_usd: 80.0,
        descripcion: "Vinil microperforado para vitrina",
        dimensiones: "1.20 x 2.00 m (2.40 m²)",
        acabados: "Corte recto",
        servicios: {
          id: "srv-2",
          nombre: "Microperforado",
        },
      },
    ],
  },
  {
    id: "ped-3",
    numero_orden: 1003,
    estado: "en_produccion",
    total_usd: 200.0,
    creado_en: "2026-10-22T09:15:00Z",
    anulado: false,
    motivo_anulacion: null,
    clientes: {
      nombre: "Inversiones del Centro",
      telefono: null,
    },
    pagos: [],
    tasas_cambio: {
      valor_bs_por_usd: 40.0,
    },
    pedido_items: [],
  },
];

describe("PedidosDirectorioView (Master-Detail 5:7)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renderiza la vista dividida con listado de órdenes y ficha viva seleccionada por defecto", () => {
    render(
      <PedidosDirectorioView
        pedidos={PEDIDOS_MOCK}
        q=""
        rolUsuario="operativo"
        cursorActivo={null}
        siguienteCursor={null}
      />,
    );

    // Listado izquierdo contiene las 3 órdenes
    expect(screen.getByText("#1001")).toBeInTheDocument();
    expect(screen.getByText("#1002")).toBeInTheDocument();
    expect(screen.getByText("#1003")).toBeInTheDocument();

    // Ficha viva derecha contiene los detalles de la primera orden seleccionada (#1001)
    expect(screen.getByText("#ORD-1001")).toBeInTheDocument();
    expect(screen.getAllByText("Corporación Gráfica 3000").length).toBeGreaterThanOrEqual(1);

    // Renglón de pendones y medidas visibles
    expect(screen.getByText("Pendones")).toBeInTheDocument();
    expect(screen.getByText("2.00 x 1.50 m (3.00 m²)")).toBeInTheDocument();
    expect(screen.getByText("Ojetes cada 50cm")).toBeInTheDocument();

    // Mini-KPIs financieros de orden 1001: Total $150, Abonado $50, Saldo $100
    expect(screen.getByText("$150.00 USD")).toBeInTheDocument();
    expect(screen.getByText("$50.00 USD")).toBeInTheDocument();
    expect(screen.getByText("$100.00 USD")).toBeInTheDocument();
  });

  it("actualiza reactivamente la ficha viva al hacer clic en otra orden del listado", () => {
    render(
      <PedidosDirectorioView
        pedidos={PEDIDOS_MOCK}
        q=""
        rolUsuario="operativo"
        cursorActivo={null}
        siguienteCursor={null}
      />,
    );

    // Inicialmente está orden 1001
    expect(screen.getByText("#ORD-1001")).toBeInTheDocument();

    // Hacemos clic en la tarjeta de la orden #1002
    const tarjeta1002 = screen.getByText("#1002").closest("button");
    expect(tarjeta1002).not.toBeNull();
    if (tarjeta1002) fireEvent.click(tarjeta1002);

    // La ficha viva cambia a #ORD-1002
    expect(screen.getByText("#ORD-1002")).toBeInTheDocument();
    expect(screen.getAllByText("Farmacia San Rafael").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Microperforado")).toBeInTheDocument();

    // Saldo 100% Pagado
    expect(screen.getAllByText("100% Pagado").length).toBeGreaterThanOrEqual(1);
  });

  it("filtra reactivamente las órdenes mediante pestañas segmentadas", () => {
    render(
      <PedidosDirectorioView
        pedidos={PEDIDOS_MOCK}
        q=""
        rolUsuario="operativo"
        cursorActivo={null}
        siguienteCursor={null}
      />,
    );

    // Inicialmente tab "Todos" muestra las 3 órdenes
    expect(screen.getByText("#1001")).toBeInTheDocument();
    expect(screen.getByText("#1002")).toBeInTheDocument();
    expect(screen.getByText("#1003")).toBeInTheDocument();

    // Filtramos por "Listos"
    const tabListos = screen.getByRole("tab", { name: /listos/i });
    fireEvent.click(tabListos);

    // Solo debe verse la orden #1002 (en estado listo)
    expect(screen.queryByText("#1001")).not.toBeInTheDocument();
    expect(screen.getByText("#1002")).toBeInTheDocument();
    expect(screen.queryByText("#1003")).not.toBeInTheDocument();
  });

  it("permite regresar a la lista en vista móvil tras inspeccionar una orden", () => {
    render(
      <PedidosDirectorioView
        pedidos={PEDIDOS_MOCK}
        q=""
        rolUsuario="operativo"
        cursorActivo={null}
        siguienteCursor={null}
      />,
    );

    // Al seleccionar una orden en móvil, aparece el botón táctil de retorno
    const tarjeta = screen.getByText("#1001").closest("button");
    if (tarjeta) fireEvent.click(tarjeta);

    const botonVolver = screen.getByRole("button", {
      name: /← volver a lista de órdenes/i,
    });
    expect(botonVolver).toBeInTheDocument();

    // Al hacer clic en volver, regresa a la lista
    fireEvent.click(botonVolver);
    expect(screen.getByText("#1001")).toBeInTheDocument();
  });

  it("muestra estado vacío cuando no existen pedidos", () => {
    render(
      <PedidosDirectorioView
        pedidos={[]}
        q=""
        rolUsuario="operativo"
        cursorActivo={null}
        siguienteCursor={null}
      />,
    );

    expect(screen.getByText("No hay pedidos registrados")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /nueva orden/i })).toBeInTheDocument();
  });
});

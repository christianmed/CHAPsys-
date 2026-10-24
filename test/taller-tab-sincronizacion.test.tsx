import { render, screen, fireEvent, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import type { PedidoTaller } from "@/lib/pedidos/taller-mapper";

let mockSearchParamTab: string | null = null;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => ({
    get: (key: string) => (key === "tab" ? mockSearchParamTab : null),
  }),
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

import { TallerTablero } from "@/app/taller/taller-tablero";

const PEDIDOS_MOCK: PedidoTaller[] = [
  {
    id: "ped-1",
    numero_orden: 101,
    estado: "recibido",
    creado_en: new Date().toISOString(),
    listo_en: null,
    entregado_en: null,
    anulado: false,
    items: [],
  },
  {
    id: "ped-2",
    numero_orden: 102,
    estado: "en_produccion",
    creado_en: new Date().toISOString(),
    listo_en: null,
    entregado_en: null,
    anulado: false,
    items: [],
  },
  {
    id: "ped-3",
    numero_orden: 103,
    estado: "listo",
    creado_en: new Date().toISOString(),
    listo_en: null,
    entregado_en: null,
    anulado: false,
    items: [],
  },
];

describe("TallerTablero - Sincronización Reactiva de Pestañas y searchParams", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParamTab = null;
  });

  it("activa por defecto la pestaña 'activos' si no hay parámetro en URL", () => {
    render(<TallerTablero pedidosIniciales={PEDIDOS_MOCK} rolUsuario="operativo" />);

    expect(screen.getByText("ORD-0101")).toBeInTheDocument();
    expect(screen.getByText("ORD-0102")).toBeInTheDocument();
    expect(screen.getByText("ORD-0103")).toBeInTheDocument();
  });

  it("activa reactivamente la pestaña 'recibido' si la URL indica ?tab=recibido", () => {
    mockSearchParamTab = "recibido";
    render(<TallerTablero pedidosIniciales={PEDIDOS_MOCK} rolUsuario="operativo" />);

    // Solo debe mostrarse el pedido en estado recibido
    expect(screen.getByText("ORD-0101")).toBeInTheDocument();
    expect(screen.queryByText("ORD-0102")).toBeNull();
    expect(screen.queryByText("ORD-0103")).toBeNull();
  });

  it("activa reactivamente la pestaña 'en_produccion' si la URL indica ?tab=en_produccion", () => {
    mockSearchParamTab = "en_produccion";
    render(<TallerTablero pedidosIniciales={PEDIDOS_MOCK} rolUsuario="operativo" />);

    expect(screen.queryByText("ORD-0101")).toBeNull();
    expect(screen.getByText("ORD-0102")).toBeInTheDocument();
    expect(screen.queryByText("ORD-0103")).toBeNull();
  });

  it("activa reactivamente la pestaña 'listo' si la URL indica ?tab=listo", () => {
    mockSearchParamTab = "listo";
    render(<TallerTablero pedidosIniciales={PEDIDOS_MOCK} rolUsuario="operativo" />);

    expect(screen.queryByText("ORD-0101")).toBeNull();
    expect(screen.queryByText("ORD-0102")).toBeNull();
    expect(screen.getByText("ORD-0103")).toBeInTheDocument();
  });

  it("permite cambiar de pestaña manualmente haciendo clic en los botones del tablero", () => {
    render(<TallerTablero pedidosIniciales={PEDIDOS_MOCK} rolUsuario="operativo" />);

    // Al inicio muestra los 3 activos
    expect(screen.getByText("ORD-0101")).toBeInTheDocument();
    expect(screen.getByText("ORD-0102")).toBeInTheDocument();
    expect(screen.getByText("ORD-0103")).toBeInTheDocument();

    // Clic en la pestaña Recibido dentro de la barra de navegación de pestañas
    const navPestanas = screen.getByRole("navigation", { name: /filtro de estados de taller/i });
    const btnRecibido = within(navPestanas).getByRole("button", { name: /recibido/i });
    fireEvent.click(btnRecibido);

    // Debe filtrar solo a recibido
    expect(screen.getByText("ORD-0101")).toBeInTheDocument();
    expect(screen.queryByText("ORD-0102")).toBeNull();
    expect(screen.queryByText("ORD-0103")).toBeNull();
  });
});

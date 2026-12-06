import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import React from "react";
import { ComandaVista } from "@/app/comanda/[id]/comanda-vista";

const PEDIDO_MOCK = {
  id: "ped-123",
  numero_orden: 1001,
  estado: "listo",
  total_usd: 150.0,
  creado_en: "2026-10-15T10:00:00Z",
  notas: "Entrega urgente en mostrador",
  cliente: {
    nombre: "Inversiones Gráficas C.A.",
    telefono: "04141234567",
  },
  items: [
    {
      id: "item-1",
      servicio_nombre: "Pendones",
      descripcion: "Pendón 120x80 con ojales",
      dimensiones: "120x80 cm",
      acabados: "Ojales",
      cantidad: 1,
      precio_usd: 150.0,
    },
  ],
  pagos: [
    {
      monto: 150.0,
      moneda: "USD",
      referencia: "ZELLE-001",
    },
  ],
  tasa_bs: 45.0,
};

describe("ComandaVista - Retorno Contextual", () => {
  it("muestra enlace por defecto a 'Volver a Pedidos' si no se especifica parámetro volver", () => {
    render(
      <ComandaVista
        pedido={PEDIDO_MOCK}
        barcodeSvg="<svg></svg>"
        qrSvg="<svg></svg>"
      />,
    );

    const linkRetorno = screen.getByRole("link", { name: /volver a pedidos/i });
    expect(linkRetorno).toBeInTheDocument();
    expect(linkRetorno).toHaveAttribute("href", "/pedidos");
  });

  it("adapta el enlace y texto dinámicamente cuando el origen es /clientes", () => {
    render(
      <ComandaVista
        pedido={PEDIDO_MOCK}
        barcodeSvg="<svg></svg>"
        qrSvg="<svg></svg>"
        volver="/clientes"
      />,
    );

    const linkRetorno = screen.getByRole("link", { name: /volver a clientes/i });
    expect(linkRetorno).toBeInTheDocument();
    expect(linkRetorno).toHaveAttribute("href", "/clientes");
  });

  it("adapta el enlace y texto dinámicamente cuando el origen es /taller", () => {
    render(
      <ComandaVista
        pedido={PEDIDO_MOCK}
        barcodeSvg="<svg></svg>"
        qrSvg="<svg></svg>"
        volver="/taller"
      />,
    );

    const linkRetorno = screen.getByRole("link", { name: /volver al taller/i });
    expect(linkRetorno).toBeInTheDocument();
    expect(linkRetorno).toHaveAttribute("href", "/taller");
  });

  it("adapta el enlace y texto dinámicamente cuando el origen es / (Inicio)", () => {
    render(
      <ComandaVista
        pedido={PEDIDO_MOCK}
        barcodeSvg="<svg></svg>"
        qrSvg="<svg></svg>"
        volver="/"
      />,
    );

    const linkRetorno = screen.getByRole("link", { name: /volver a inicio/i });
    expect(linkRetorno).toBeInTheDocument();
    expect(linkRetorno).toHaveAttribute("href", "/");
  });

  it("aplica fallback seguro a /pedidos si el parámetro volver no está en la lista blanca", () => {
    render(
      <ComandaVista
        pedido={PEDIDO_MOCK}
        barcodeSvg="<svg></svg>"
        qrSvg="<svg></svg>"
        volver="https://malicious-site.com"
      />,
    );

    const linkRetorno = screen.getByRole("link", { name: /volver a pedidos/i });
    expect(linkRetorno).toBeInTheDocument();
    expect(linkRetorno).toHaveAttribute("href", "/pedidos");
  });
});

import { describe, it, expect } from "vitest";
import { obtenerEstilosTarjetaTaller } from "@/lib/taller/estilos-tarjeta";

describe("Estilos de Tarjeta por Estado de Taller (Horizonte 1 - Status Stripe)", () => {
  it("debe retornar estilo con superficie neutra, status stripe azul en borde izquierdo y botón neutral para 'recibido'", () => {
    const estilo = obtenerEstilosTarjetaTaller("recibido");

    expect(estilo.estado).toBe("recibido");
    expect(estilo.cardContainer).toContain("border");
    expect(estilo.cardContainer).toContain("border-l-4");
    expect(estilo.cardContainer).toMatch(/border-l-blue|border-l-\[#7aa2f7\]/i);
    // Superficie neutra sin fondos de colores
    expect(estilo.cardContainer).toContain("bg-white");
    expect(estilo.cardContainer).toContain("dark:bg-[#1a1b26]");
    expect(estilo.cardContainer).not.toMatch(/bg-blue-50|bg-blue-950/);
    // Botón de acción debe ser neutral (sin bg-sky-600 ni bg-blue-600)
    expect(estilo.btnAction).not.toMatch(/bg-sky-600|bg-blue-600/);
    expect(estilo.btnAction).toMatch(/zinc|\[#1f202c\]/);
    // Icono correspondiente: Play
    expect(estilo.iconoAccion).toBe("Play");
  });

  it("debe retornar estilo con superficie neutra, status stripe ámbar y botón neutral para 'en_produccion'", () => {
    const estilo = obtenerEstilosTarjetaTaller("en_produccion");

    expect(estilo.estado).toBe("en_produccion");
    expect(estilo.cardContainer).toContain("border-l-4");
    expect(estilo.cardContainer).toMatch(/border-l-amber|border-l-\[#e0af68\]/i);
    // Superficie neutra
    expect(estilo.cardContainer).toContain("bg-white");
    expect(estilo.cardContainer).toContain("dark:bg-[#1a1b26]");
    expect(estilo.cardContainer).not.toMatch(/bg-amber-50|bg-amber-950/);
    // Botón de acción debe ser neutral
    expect(estilo.btnAction).not.toMatch(/bg-amber-600/);
    expect(estilo.btnAction).toMatch(/zinc|\[#1f202c\]/);
    // Icono correspondiente: Printer
    expect(estilo.iconoAccion).toBe("Printer");
  });

  it("debe retornar estilo con superficie neutra, status stripe esmeralda y botón neutral para 'listo'", () => {
    const estilo = obtenerEstilosTarjetaTaller("listo");

    expect(estilo.estado).toBe("listo");
    expect(estilo.cardContainer).toContain("border-l-4");
    expect(estilo.cardContainer).toMatch(/border-l-emerald|border-l-\[#9ece6a\]/i);
    // Superficie neutra
    expect(estilo.cardContainer).toContain("bg-white");
    expect(estilo.cardContainer).toContain("dark:bg-[#1a1b26]");
    expect(estilo.cardContainer).not.toMatch(/bg-emerald-50|bg-emerald-950/);
    // Botones de acción neutrales
    expect(estilo.btnAction).toMatch(/zinc|\[#1f202c\]/);
    // Icono correspondiente para entrega: PackageCheck
    expect(estilo.iconoAccion).toBe("PackageCheck");
  });

  it("debe retornar estilos para cobrar saldo que sean claros y sin colores chillones", () => {
    const estilo = obtenerEstilosTarjetaTaller("listo");
    // Botón de cobrar saldo debe tener jerarquía clara pero sobria
    expect(estilo.btnCobrarSaldo).toBeDefined();
    expect(estilo.btnCobrarSaldo).not.toContain("bg-amber-600");
    expect(estilo.iconoCobrar).toBe("HandCoins");
  });
});


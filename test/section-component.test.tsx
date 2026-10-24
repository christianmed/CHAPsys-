import { describe, it, expect } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import { Section, SectionHeader } from "@/components/ui/section";

describe("Section & SectionHeader Components", () => {
  describe("SectionHeader", () => {
    it("debe renderizar el título como h2 por defecto", () => {
      render(<SectionHeader title="Estado de Producción en Vivo" />);
      const heading = screen.getByRole("heading", { level: 2, name: /estado de producción en vivo/i });
      expect(heading).toBeInTheDocument();
      expect(heading.tagName).toBe("H2");
    });

    it("debe renderizar como h3 si level=3", () => {
      render(<SectionHeader title="Despachos y Trabajos Listos" level={3} />);
      const heading = screen.getByRole("heading", { level: 3, name: /despachos y trabajos listos/i });
      expect(heading).toBeInTheDocument();
      expect(heading.tagName).toBe("H3");
    });

    it("debe renderizar subtítulo opcional", () => {
      render(
        <SectionHeader
          title="Cobranzas"
          subtitle="Historial multimoneda de la jornada"
        />,
      );
      expect(screen.getByText(/historial multimoneda de la jornada/i)).toBeInTheDocument();
    });

    it("debe renderizar badge y slot de action a la derecha", () => {
      render(
        <SectionHeader
          title="Despachos"
          badge={<span data-testid="test-badge">4 activas</span>}
          action={<button type="button">Ver más</button>}
        />,
      );
      expect(screen.getByTestId("test-badge")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /ver más/i })).toBeInTheDocument();
    });

    it("soporta variante compacta/subsección para columnas internas", () => {
      render(
        <SectionHeader
          title="Columna Secundaria"
          variant="subtle"
          data-testid="subtle-header"
        />,
      );
      expect(screen.getByRole("heading", { name: /columna secundaria/i })).toBeInTheDocument();
    });

    it("soporta variante form para títulos de bloques en formularios operativos", () => {
      render(
        <SectionHeader
          title="Servicios y acabados"
          variant="form"
        />,
      );
      const heading = screen.getByRole("heading", { name: /servicios y acabados/i });
      expect(heading).toHaveClass("text-base", "font-semibold");
    });
  });

  describe("Section", () => {
    it("debe renderizar elemento semántico <section> con su encabezado e hijos", () => {
      render(
        <Section title="Métricas en Vivo">
          <div data-testid="child-content">Contenido de métricas</div>
        </Section>,
      );

      const section = screen.getByRole("region", { name: /métricas en vivo/i });
      expect(section).toBeInTheDocument();
      expect(screen.getByTestId("child-content")).toBeInTheDocument();
    });

    it("debe conectar aria-labelledby con el id del encabezado", () => {
      render(
        <Section id="metricas-seccion" title="Métricas">
          <div>Contenido</div>
        </Section>,
      );

      const heading = screen.getByRole("heading", { name: /métricas/i });
      expect(heading).toHaveAttribute("id", "metricas-seccion-heading");
      const section = screen.getByRole("region", { name: /métricas/i });
      expect(section).toHaveAttribute("aria-labelledby", "metricas-seccion-heading");
    });

    it("permite renderizar sin id explícito generando uno accesible", () => {
      render(
        <Section title="Navegación Rápida">
          <div>Botones</div>
        </Section>,
      );

      const section = screen.getByRole("region", { name: /navegación rápida/i });
      expect(section).toBeInTheDocument();
    });
  });
});

import { describe, expect, it } from "vitest";
import {
  parsearMedida,
  extraerDimensionesMetros,
  calcularAreaM2,
  calcularSubtotalItem,
  calcularTotalRenglones,
  formatearMonedaUsd,
  formatearM2,
} from "@/lib/pedidos/calculos-renglones";

describe("lib/pedidos/calculos-renglones — Deep Module de cálculo matemático", () => {
  describe("parsearMedida", () => {
    it("parsea números puros y cadenas con punto decimal", () => {
      expect(parsearMedida(1.5)).toBe(1.5);
      expect(parsearMedida("1.5")).toBe(1.5);
      expect(parsearMedida(" 2.75 ")).toBe(2.75);
    });

    it("soporta coma como separador decimal venezolano/latino", () => {
      expect(parsearMedida("1,5")).toBe(1.5);
      expect(parsearMedida("3,25")).toBe(3.25);
      expect(parsearMedida(" 0,80 ")).toBe(0.8);
    });

    it("retorna 0 para valores nulos, vacíos o no numéricos", () => {
      expect(parsearMedida(null)).toBe(0);
      expect(parsearMedida(undefined)).toBe(0);
      expect(parsearMedida("")).toBe(0);
      expect(parsearMedida("abc")).toBe(0);
      expect(parsearMedida(Number.NaN)).toBe(0);
    });

    it("retorna 0 para números negativos (evita dimensiones o precios inválidos)", () => {
      expect(parsearMedida(-5)).toBe(0);
      expect(parsearMedida("-1.2")).toBe(0);
    });
  });

  describe("extraerDimensionesMetros", () => {
    it("extrae ancho, alto y área en metros a partir de notación estándar con 'x' o 'X'", () => {
      const res = extraerDimensionesMetros("1.20 x 0.80");
      expect(res).not.toBeNull();
      expect(res?.ancho).toBe(1.2);
      expect(res?.alto).toBe(0.8);
      expect(res?.areaM2).toBe(0.96);
    });

    it("soporta coma decimal y sufijo 'm' o 'mts'", () => {
      const res = extraerDimensionesMetros("1,50 x 2,00 m");
      expect(res).not.toBeNull();
      expect(res?.ancho).toBe(1.5);
      expect(res?.alto).toBe(2);
      expect(res?.areaM2).toBe(3);
    });

    it("convierte automáticamente centímetros ('cm') a metros", () => {
      const res = extraerDimensionesMetros("120 x 80 cm");
      expect(res).not.toBeNull();
      expect(res?.ancho).toBe(1.2);
      expect(res?.alto).toBe(0.8);
      expect(res?.areaM2).toBe(0.96);
    });

    it("retorna null si el formato no coincide con dos medidas separadas por 'x'", () => {
      expect(extraerDimensionesMetros("")).toBeNull();
      expect(extraerDimensionesMetros(null)).toBeNull();
      expect(extraerDimensionesMetros(undefined)).toBeNull();
      expect(extraerDimensionesMetros("1.20")).toBeNull();
      expect(extraerDimensionesMetros("pendiente por definir")).toBeNull();
    });
  });

  describe("calcularAreaM2", () => {
    it("calcula área multiplicando ancho por alto con precisión a 4 decimales", () => {
      expect(calcularAreaM2(1.2, 0.8)).toBe(0.96);
      expect(calcularAreaM2(2.5, 3)).toBe(7.5);
    });

    it("multiplica por cantidad de unidades cuando se especifica", () => {
      expect(calcularAreaM2(1.2, 0.8, 3)).toBe(2.88);
      expect(calcularAreaM2(1, 1, 5)).toBe(5);
    });

    it("retorna 0 si ancho, alto o cantidad son menores o iguales a cero", () => {
      expect(calcularAreaM2(0, 5)).toBe(0);
      expect(calcularAreaM2(5, -1)).toBe(0);
      expect(calcularAreaM2(2, 2, 0)).toBe(0);
    });
  });

  describe("calcularSubtotalItem", () => {
    it("calcula cantidad * precio_usd con redondeo a 2 decimales", () => {
      expect(calcularSubtotalItem(2, 15.5)).toBe(31);
      expect(calcularSubtotalItem(3, 10.333)).toBe(31);
      expect(calcularSubtotalItem("2", "12.50")).toBe(25);
    });

    it("tolera entradas en string con comas", () => {
      expect(calcularSubtotalItem("2", "12,50")).toBe(25);
    });

    it("retorna 0 para entradas inválidas o negativas", () => {
      expect(calcularSubtotalItem(0, 100)).toBe(0);
      expect(calcularSubtotalItem(-1, 100)).toBe(0);
      expect(calcularSubtotalItem(5, -10)).toBe(0);
      expect(calcularSubtotalItem("invalido", 10)).toBe(0);
    });
  });

  describe("calcularTotalRenglones", () => {
    it("calcula la suma total de renglones redondeada a 2 decimales", () => {
      const items = [
        { cantidad: 2, precio_usd: 15.5 },
        { cantidad: 1, precio_usd: 10.25 },
        { cantidad: 3, precio_usd: 5.1 },
      ];
      // 31.00 + 10.25 + 15.30 = 56.55
      expect(calcularTotalRenglones(items)).toBe(56.55);
    });

    it("ignora renglones con valores vacíos o inválidos", () => {
      const items = [
        { cantidad: 1, precio_usd: 20 },
        { cantidad: 0, precio_usd: 50 },
        { cantidad: "invalid", precio_usd: 30 },
      ];
      expect(calcularTotalRenglones(items)).toBe(20);
    });

    it("retorna 0 si la lista está vacía", () => {
      expect(calcularTotalRenglones([])).toBe(0);
    });
  });

  describe("formateadores", () => {
    it("formatea montos en USD con dos decimales", () => {
      expect(formatearMonedaUsd(25)).toBe("$25.00");
      expect(formatearMonedaUsd(25.5)).toBe("$25.50");
      expect(formatearMonedaUsd(0)).toBe("$0.00");
    });

    it("formatea metros cuadrados con sufijo m²", () => {
      expect(formatearM2(1.5)).toBe("1.50 m²");
      expect(formatearM2(0.96)).toBe("0.96 m²");
    });
  });
});

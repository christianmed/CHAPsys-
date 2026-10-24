/**
 * lib/pedidos/calculos-renglones.ts — Deep Module de cálculo matemático de renglones y medidas.
 *
 * Encapsula la lógica pura de normalización de medidas (separadores decimales, unidades cm/m),
 * cálculo de metros cuadrados (m²), subtotales y totalización de órdenes de trabajo.
 * Diseñado conforme a la filosofía de Deep Modules (interfaz mínima, lógica profunda y aislada de UI).
 */

/**
 * Parsea una medida o valor numérico que puede venir como string o número.
 * Soporta tanto punto (`.`) como coma (`,`) como separador decimal.
 * Devuelve 0 si el valor es nulo, inválido, negativo o NaN.
 */
export function parsearMedida(valor: string | number | null | undefined): number {
  if (valor === null || valor === undefined) return 0;
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor > 0 ? valor : 0;
  }

  const limpio = valor.trim().replace(",", ".");
  if (limpio === "") return 0;

  const num = Number.parseFloat(limpio);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * Resultado de la extracción de medidas de un texto de dimensiones.
 */
export type DimensionesExtraidas = {
  ancho: number;
  alto: number;
  areaM2: number;
};

/**
 * Extrae ancho, alto y calcula el área en metros cuadrados (m²) a partir de
 * cadenas típicas de talleres (ej: "1.20 x 0.80", "1,50 x 2,00 m", "120 x 80 cm").
 * Retorna `null` si el texto no contiene un formato de medidas reconocible con `x` o `X`.
 */
export function extraerDimensionesMetros(
  dimensiones: string | null | undefined,
): DimensionesExtraidas | null {
  if (!dimensiones) return null;

  const texto = dimensiones.trim().toLowerCase();
  if (!texto) return null;

  // Busca el patrón: <numero> <separador x> <numero> [unidad opcional]
  const regex = /^(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)(?:\s*(m|mts|cm|mm))?$/i;
  const match = texto.match(regex);
  if (!match) return null;

  let ancho = parsearMedida(match[1]);
  let alto = parsearMedida(match[2]);
  const unidad = match[3]?.toLowerCase();

  if (ancho <= 0 || alto <= 0) return null;

  // Si la unidad es centímetros o milímetros, convertir a metros
  if (unidad === "cm") {
    ancho = ancho / 100;
    alto = alto / 100;
  } else if (unidad === "mm") {
    ancho = ancho / 1000;
  }

  const areaM2 = calcularAreaM2(ancho, alto);
  return {
    ancho: Math.round(ancho * 10000) / 10000,
    alto: Math.round(alto * 10000) / 10000,
    areaM2,
  };
}

/**
 * Calcula el área en metros cuadrados multiplicando ancho por alto y opcionalmente por cantidad.
 * Redondea a 4 decimales para precisión en gran formato.
 */
export function calcularAreaM2(
  ancho: number,
  alto: number,
  cantidad = 1,
): number {
  if (ancho <= 0 || alto <= 0 || cantidad <= 0) return 0;
  const areaTotal = ancho * alto * cantidad;
  return Math.round(areaTotal * 10000) / 10000;
}

/**
 * Calcula el subtotal en USD de un renglón (cantidad * precio_unitario),
 * redondeado estrictamente a 2 decimales para evitar desbordes de coma flotante IEEE 754.
 */
export function calcularSubtotalItem(
  cantidad: number | string,
  precioUnitario: number | string,
): number {
  const cant = parsearMedida(cantidad);
  const precio = parsearMedida(precioUnitario);

  if (cant <= 0 || precio <= 0) return 0;
  return Math.round(cant * precio * 100) / 100;
}

/**
 * Calcula el total consolidado de una lista de renglones.
 */
export function calcularTotalRenglones(
  items: Array<{ cantidad: number | string; precio_usd: number | string }>,
): number {
  if (!Array.isArray(items) || items.length === 0) return 0;

  const total = items.reduce((acc, item) => {
    return acc + calcularSubtotalItem(item.cantidad, item.precio_usd);
  }, 0);

  return Math.round(total * 100) / 100;
}

/**
 * Formatea un valor numérico como divisa en USD ($XX.XX).
 */
export function formatearMonedaUsd(monto: number): string {
  const val = Number.isFinite(monto) && monto >= 0 ? monto : 0;
  return `$${val.toFixed(2)}`;
}

/**
 * Formatea un área en metros cuadrados (ej: "1.50 m²").
 */
export function formatearM2(m2: number): string {
  const val = Number.isFinite(m2) && m2 >= 0 ? m2 : 0;
  return `${val.toFixed(2)} m²`;
}

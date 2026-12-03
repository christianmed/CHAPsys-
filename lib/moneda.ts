/**
 * Utilitario centralizado de redondeo financiero y formateo contable (USD / Bs.).
 * Garantiza redondeo estándar half-up a exactamente 2 decimales y formato uniforme
 * venezolano para Bolívares (`Bs. 00.000,00`) e internacional para Dólares (`$0,000.00`).
 */

/**
 * Redondea un monto financiero hacia arriba en el punto medio (half-up) a exactamente 2 decimales.
 */
export function redondearMonedaHalfUp(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  const signo = valor < 0 ? -1 : 1;
  const abs = Math.abs(valor);
  // Desplazamiento decimal libre de error binario IEEE-754 (ej. 1.005 -> 1.01)
  const escalado = Number(`${abs.toFixed(6)}e+2`);
  const redondeado = Math.round(escalado + 1e-9) / 100;
  const resultado = signo * redondeado;
  return Object.is(resultado, -0) ? 0 : resultado;
}

/**
 * Formatea un monto en Bolívares usando separador venezolano (`Bs. 35.071,90`) y 2 decimales exactos.
 */
export function formatearMonedaBs(valor: number): string {
  const monto = redondearMonedaHalfUp(valor);
  return `Bs. ${monto.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formatea un monto en Dólares (`$1,250.50`) con redondeo half-up a 2 decimales exactos.
 */
export function formatearMonedaUSD(valor: number): string {
  const monto = redondearMonedaHalfUp(valor);
  return `$${monto.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

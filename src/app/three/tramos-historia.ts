/**
 * Tramos de la historia guiada por scroll (progreso de 0 a 1). Archivo aparte para que el texto
 * de la historia pueda usarlos sin cargar Three.js en el paquete inicial.
 *
 * 0 → TRAMO_INICIO: el colchón entra y gira.
 * TRAMO_INICIO → TRAMO_FIN: cada capa se separa en su propio tramo, de arriba hacia abajo.
 * TRAMO_FIN → 1: todas las capas quedan abiertas.
 */
export const TRAMO_INICIO = 0.15;
export const TRAMO_FIN = 0.85;

/** Paso de la historia: -1 introducción, 0…n-1 la capa que se está separando, n final. */
export function pasoHistoria(progreso: number, numeroCapas: number): number {
  if (progreso < TRAMO_INICIO) {
    return -1;
  }
  if (progreso >= TRAMO_FIN) {
    return numeroCapas;
  }
  const tramo = (TRAMO_FIN - TRAMO_INICIO) / Math.max(1, numeroCapas);
  return Math.min(numeroCapas - 1, Math.floor((progreso - TRAMO_INICIO) / tramo));
}

/** Apertura del colchón explosionado (0 a 1) según el avance del scroll en la sección. */
export function progresoExplosion(progreso: number): number {
  return Math.min(1, Math.max(0, (progreso - TRAMO_INICIO) / (TRAMO_FIN - TRAMO_INICIO)));
}

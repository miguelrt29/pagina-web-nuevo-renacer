/**
 * Coreografía de la vista explosionada, sin Three.js: la usan la escena 3D y el componente
 * (para iluminar la capa activa) sin cargar Three.js en el paquete inicial.
 *
 * Hay 4 capas que se separan (la base de resortes no se mueve). Cada una abre el hueco que la
 * separa de la capa de abajo, empezando por la cubierta: primero sube la cubierta, luego la
 * viscoelástica arrastra a la cubierta, y así hasta que se ven los resortes.
 */
export const CAPAS_MOVILES = 4;
/** Retraso entre una capa y la siguiente, como fracción del progreso total. */
export const ESCALON = 0.18;
/** Duración del movimiento de cada capa, como fracción del progreso total. */
export const DURACION_CAPA = 1 - (CAPAS_MOVILES - 1) * ESCALON;

const limitar = (valor: number) => Math.min(1, Math.max(0, valor));

/**
 * Progreso propio (0 a 1) del hueco que abre la capa `orden`, contado desde arriba:
 * 0 cubierta, 1 viscoelástica, 2 transición, 3 núcleo de alta densidad.
 */
export function progresoCapa(progreso: number, orden: number): number {
  return limitar((limitar(progreso) - orden * ESCALON) / DURACION_CAPA);
}

/**
 * Capa que se resalta en la lista (de arriba hacia abajo, 0 a 4): la última que empezó a
 * separarse. La base (4) se resalta al final, cuando ya se ven los resortes. -1 si está cerrado.
 */
export function capaActiva(progreso: number): number {
  if (progreso >= 0.999) {
    return CAPAS_MOVILES;
  }
  let activa = -1;
  for (let orden = 0; orden < CAPAS_MOVILES; orden++) {
    if (progresoCapa(progreso, orden) > 0.02) {
      activa = orden;
    }
  }
  return activa;
}

/** Curva suave de entrada y salida para la cámara. */
export function suavizar(t: number): number {
  const x = limitar(t);
  return x * x * (3 - 2 * x);
}

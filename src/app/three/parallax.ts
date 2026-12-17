/**
 * Parallax por capas: cada capa lleva `data-profundidad` (0 = acompaña al contenido, más alto =
 * se queda más atrás). Un solo listener de scroll pasivo y como mucho un cálculo por cuadro.
 * Solo escribe `transform`, nada de layout. Con movimiento reducido no hace nada.
 */
export class Parallax {
  private idCuadro = 0;
  private activo = false;
  private readonly alDesplazar = () => this.programar();

  constructor(
    private readonly anfitrion: HTMLElement,
    private readonly capas: () => readonly HTMLElement[],
    private readonly intensidad = 1,
  ) {
    const reducir =
      typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducir || typeof requestAnimationFrame !== 'function') {
      return;
    }
    this.activo = true;
    window.addEventListener('scroll', this.alDesplazar, { passive: true });
    window.addEventListener('resize', this.alDesplazar, { passive: true });
    this.programar();
  }

  /** Vuelve a calcular, por ejemplo después de que cambien las capas. */
  refrescar(): void {
    if (this.activo) {
      this.programar();
    }
  }

  destruir(): void {
    cancelAnimationFrame(this.idCuadro);
    window.removeEventListener('scroll', this.alDesplazar);
    window.removeEventListener('resize', this.alDesplazar);
  }

  private programar(): void {
    if (this.idCuadro === 0) {
      this.idCuadro = requestAnimationFrame(() => {
        this.idCuadro = 0;
        this.mover();
      });
    }
  }

  private mover(): void {
    const caja = this.anfitrion.getBoundingClientRect();
    const alto = window.innerHeight;
    if (caja.bottom < 0 || caja.top > alto) {
      return;
    }
    // Distancia del centro del anfitrión al centro de la ventana: 0 cuando está centrado.
    const distancia = alto / 2 - (caja.top + caja.height / 2);
    for (const capa of this.capas()) {
      const factor = Number(capa.dataset['profundidad'] ?? 0) * this.intensidad;
      capa.style.transform = `translate3d(0, ${(distancia * factor).toFixed(1)}px, 0)`;
    }
  }
}

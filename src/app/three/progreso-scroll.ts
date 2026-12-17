/**
 * Calcula cuánto se ha recorrido de una sección alta con contenido fijo (sticky):
 * 0 cuando su borde superior toca el de la ventana, 1 cuando su borde inferior toca el inferior.
 * Usa un listener pasivo y como mucho un cálculo por cuadro.
 */
export class ProgresoScroll {
  private idCuadro = 0;
  private readonly alDesplazar = () => this.programar();

  constructor(
    private readonly seccion: HTMLElement,
    private readonly alCambiar: (progreso: number) => void,
  ) {
    window.addEventListener('scroll', this.alDesplazar, { passive: true });
    window.addEventListener('resize', this.alDesplazar, { passive: true });
    this.programar();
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
        this.calcular();
      });
    }
  }

  private calcular(): void {
    const caja = this.seccion.getBoundingClientRect();
    const recorrido = caja.height - window.innerHeight;
    const progreso = recorrido > 0 ? -caja.top / recorrido : 0;
    this.alCambiar(Math.min(1, Math.max(0, progreso)));
  }
}

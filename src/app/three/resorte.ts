/**
 * Resorte físico simple (masa = 1). Se puede cambiar el objetivo en cualquier momento
 * y conserva la velocidad, así que una animación interrumpida retoma desde donde va.
 */
export class Resorte {
  valor: number;
  velocidad = 0;
  objetivo: number;
  private rigidez = 0;
  private amortiguacion = 0;

  constructor(
    inicial: number,
    rigidez = 180,
    private readonly proporcionCritica = 0.9,
  ) {
    this.valor = inicial;
    this.objetivo = inicial;
    this.setRigidez(rigidez);
  }

  /** Cambia la rigidez manteniendo la misma proporción de amortiguación. */
  setRigidez(rigidez: number): void {
    this.rigidez = rigidez;
    this.amortiguacion = 2 * Math.sqrt(rigidez) * this.proporcionCritica;
  }

  /** Avanza la simulación `dt` segundos. */
  avanzar(dt: number): void {
    // Sub-pasos para mantener estable la integración aunque baje la tasa de cuadros.
    const pasos = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / pasos;
    for (let i = 0; i < pasos; i++) {
      const fuerza = this.rigidez * (this.objetivo - this.valor) - this.amortiguacion * this.velocidad;
      this.velocidad += fuerza * h;
      this.valor += this.velocidad * h;
    }
  }

  saltar(valor: number): void {
    this.valor = valor;
    this.objetivo = valor;
    this.velocidad = 0;
  }

  get enReposo(): boolean {
    return Math.abs(this.objetivo - this.valor) < 0.0005 && Math.abs(this.velocidad) < 0.0005;
  }
}

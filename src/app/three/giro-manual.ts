/** Radianes de giro por cada píxel arrastrado. */
const GIRO_POR_PIXEL = 0.0085;
/** Inclinación permitida respecto a la vista original (radianes): un poco abajo, más arriba. */
const INCLINACION_MIN = -0.3;
const INCLINACION_MAX = 0.62;
/** Freno de la inercia: fracción de velocidad que queda tras un segundo. */
const FRICCION = 0.04;
/** Velocidad (rad/s) por debajo de la cual el giro se considera detenido. */
const VELOCIDAD_MINIMA = 0.02;
/** Píxeles que hay que mover antes de decidir si el gesto es un giro. */
const UMBRAL_GESTO = 6;

/**
 * Giro libre del colchón con el mouse o el dedo: 360° a los lados con inercia al soltar y una
 * inclinación limitada arriba/abajo (solo con mouse: en pantallas táctiles el gesto vertical
 * sigue bajando la página, gracias a `touch-action: pan-y` en el lienzo).
 * El colchón se queda en el ángulo en que se suelta.
 */
export class GiroManual {
  /** Giro extra a los lados (radianes), sumado al giro que da el scroll. */
  giro = 0;
  /** Inclinación extra de la cámara (radianes). */
  inclinacion = 0;
  arrastrando = false;
  /** Si el último gesto fue un arrastre (para no tomarlo como un toque). */
  fueArrastre = false;

  private velocidad = 0;
  private idPuntero: number | null = null;
  private decidido = false;
  private inicioX = 0;
  private inicioY = 0;
  private ultimoX = 0;
  private ultimoY = 0;
  private ultimoTiempo = 0;
  private yaGiro = false;

  constructor(
    private readonly elemento: HTMLElement,
    private readonly alMover: () => void,
    private readonly alPrimerGiro: () => void,
    private readonly sinInercia: boolean,
  ) {
    elemento.addEventListener('pointerdown', this.alBajar);
    elemento.addEventListener('pointermove', this.alMoverPuntero);
    elemento.addEventListener('pointerup', this.alSoltar);
    elemento.addEventListener('pointercancel', this.alCancelar);
    elemento.addEventListener('lostpointercapture', this.alCancelar);
  }

  /** Aplica la inercia. Devuelve si el giro sigue en movimiento. */
  avanzar(dt: number): boolean {
    if (this.arrastrando || this.velocidad === 0) {
      return this.arrastrando;
    }
    this.giro += this.velocidad * dt;
    this.velocidad *= Math.pow(FRICCION, dt);
    if (Math.abs(this.velocidad) < VELOCIDAD_MINIMA) {
      this.velocidad = 0;
    }
    return this.velocidad !== 0;
  }

  destruir(): void {
    this.elemento.removeEventListener('pointerdown', this.alBajar);
    this.elemento.removeEventListener('pointermove', this.alMoverPuntero);
    this.elemento.removeEventListener('pointerup', this.alSoltar);
    this.elemento.removeEventListener('pointercancel', this.alCancelar);
    this.elemento.removeEventListener('lostpointercapture', this.alCancelar);
  }

  private readonly alBajar = (evento: PointerEvent): void => {
    if (this.idPuntero !== null || (evento.pointerType === 'mouse' && evento.button !== 0)) {
      return;
    }
    this.idPuntero = evento.pointerId;
    this.decidido = false;
    this.fueArrastre = false;
    this.velocidad = 0;
    this.inicioX = this.ultimoX = evento.clientX;
    this.inicioY = this.ultimoY = evento.clientY;
    this.ultimoTiempo = evento.timeStamp;
  };

  private readonly alMoverPuntero = (evento: PointerEvent): void => {
    if (evento.pointerId !== this.idPuntero) {
      return;
    }
    if (!this.decidido) {
      const dx = evento.clientX - this.inicioX;
      const dy = evento.clientY - this.inicioY;
      if (Math.hypot(dx, dy) < UMBRAL_GESTO) {
        return;
      }
      // Con el dedo, un gesto más vertical que horizontal es scroll de la página: se ignora.
      if (evento.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx)) {
        this.idPuntero = null;
        return;
      }
      this.decidido = true;
      this.arrastrando = true;
      this.fueArrastre = true;
      this.elemento.setPointerCapture(evento.pointerId);
      this.elemento.classList.add('girando');
      if (!this.yaGiro) {
        this.yaGiro = true;
        this.alPrimerGiro();
      }
    }

    const dx = evento.clientX - this.ultimoX;
    const dy = evento.clientY - this.ultimoY;
    const dt = Math.max((evento.timeStamp - this.ultimoTiempo) / 1000, 1 / 240);
    this.ultimoX = evento.clientX;
    this.ultimoY = evento.clientY;
    this.ultimoTiempo = evento.timeStamp;

    const paso = dx * GIRO_POR_PIXEL;
    this.giro += paso;
    // Velocidad suavizada para que la inercia no dependa de un solo evento.
    this.velocidad = this.velocidad * 0.6 + (paso / dt) * 0.4;
    if (evento.pointerType === 'mouse') {
      this.inclinacion = Math.min(
        INCLINACION_MAX,
        Math.max(INCLINACION_MIN, this.inclinacion + dy * GIRO_POR_PIXEL * 0.7),
      );
    }
    this.alMover();
  };

  private readonly alSoltar = (evento: PointerEvent): void => {
    if (evento.pointerId !== this.idPuntero) {
      return;
    }
    // Si el puntero llevaba quieto un momento antes de soltar, no hay inercia.
    if (this.sinInercia || evento.timeStamp - this.ultimoTiempo > 90) {
      this.velocidad = 0;
    }
    this.terminar();
  };

  private readonly alCancelar = (evento: PointerEvent): void => {
    if (evento.pointerId === this.idPuntero) {
      this.velocidad = 0;
      this.terminar();
    }
  };

  private terminar(): void {
    this.idPuntero = null;
    this.decidido = false;
    this.arrastrando = false;
    this.elemento.classList.remove('girando');
    this.alMover();
  }
}

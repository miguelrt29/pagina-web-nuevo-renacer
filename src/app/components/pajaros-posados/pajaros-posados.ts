import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';

export type IdPajaro = 'pechirrojo' | 'barranquero' | 'colibri' | 'toche';
type EstadoPajaro = 'posado' | 'volando' | 'oculto' | 'regresando';

/** Tiempos del vuelo (ms): salir volando, quedarse fuera y volver a posarse. */
const VUELO_MS = 600;
const FUERA_MS = 3400;
const REGRESO_MS = 500;
/** Con movimiento reducido el pájaro solo se desvanece y reaparece. */
const DESVANECER_MS = 200;

@Component({
  selector: 'app-pajaros-posados',
  templateUrl: './pajaros-posados.html',
  styleUrl: './pajaros-posados.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class PajarosPosados {
  /** Si se indica, muestra solo ese pájaro (por ejemplo, uno posado sobre cada botón). */
  readonly solo = input<IdPajaro | null>(null);
  protected readonly pajaros = computed<IdPajaro[]>(() => {
    const solo = this.solo();
    return solo ? [solo] : ['pechirrojo', 'barranquero', 'colibri', 'toche'];
  });
  protected readonly estados = signal<Record<IdPajaro, EstadoPajaro>>({
    pechirrojo: 'posado',
    barranquero: 'posado',
    colibri: 'posado',
    toche: 'posado',
  });

  private readonly reducirMovimiento =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly temporizadores = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.temporizadores.forEach((t) => clearTimeout(t));
      this.temporizadores.clear();
    });
  }

  /** Al tocarlo, el pájaro sale volando y vuelve a su sitio unos segundos después. */
  protected espantar(id: IdPajaro): void {
    if (this.estados()[id] !== 'posado') {
      return;
    }
    const salida = this.reducirMovimiento ? DESVANECER_MS : VUELO_MS;
    this.cambiar(id, 'volando');
    this.despues(salida, () => this.cambiar(id, 'oculto'));
    this.despues(salida + FUERA_MS, () => this.cambiar(id, 'regresando'));
    this.despues(salida + FUERA_MS + REGRESO_MS, () => this.cambiar(id, 'posado'));
  }

  private cambiar(id: IdPajaro, estado: EstadoPajaro): void {
    this.estados.update((estados) => ({ ...estados, [id]: estado }));
  }

  private despues(ms: number, accion: () => void): void {
    const temporizador = setTimeout(() => {
      this.temporizadores.delete(temporizador);
      accion();
    }, ms);
    this.temporizadores.add(temporizador);
  }
}

import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Capa } from '../../models/colchon.model';
import type { EscenaColchon, PosicionEtiqueta } from '../../three/escena-colchon';

type EstadoVisor = 'cargando' | 'listo' | 'sin-webgl';

@Component({
  selector: 'app-visor-colchon',
  templateUrl: './visor-colchon.html',
  styleUrl: './visor-colchon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisorColchon {
  readonly capas = input.required<Capa[]>();
  readonly nombre = input.required<string>();
  /** `hover`: se abre al pasar el cursor. `scroll`: la apertura la marca el scroll (setProgreso). */
  readonly modo = input<'hover' | 'scroll'>('hover');

  protected readonly abierto = signal(false);
  protected readonly estado = signal<EstadoVisor>('cargando');
  protected readonly descripcion = computed(
    () => `Colchón ${this.nombre()} en 3D. Capas de arriba hacia abajo: ${this.capas().map((c) => c.nombre).join(', ')}.`,
  );

  /** En pantallas táctiles no hay "pasar el cursor": se abre con un toque. */
  protected readonly puedeHover =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  private readonly escenario = viewChild.required<ElementRef<HTMLElement>>('escenario');
  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly etiquetas = viewChildren<ElementRef<HTMLElement>>('etiqueta');

  private escena?: EscenaColchon;
  private destruido = false;
  private progresoPendiente = 0;

  constructor() {
    afterNextRender(() => void this.iniciar());

    effect(() => {
      const capas = this.capas();
      untracked(() => this.escena?.setCapas(capas));
    });

    effect(() => {
      const abierto = this.abierto();
      untracked(() => this.escena?.setAbierto(abierto));
    });

    inject(DestroyRef).onDestroy(() => {
      this.destruido = true;
      this.escena?.destruir();
    });
  }

  /**
   * Modo scroll: progreso de 0 a 1. Se llama en cada evento de scroll, así que va directo
   * a la escena sin pasar por la detección de cambios.
   */
  setProgreso(progreso: number): void {
    this.progresoPendiente = progreso;
    this.escena?.setProgreso(progreso);
  }

  protected alEntrar(evento: PointerEvent): void {
    if (this.modo() === 'hover' && this.puedeHover && evento.pointerType === 'mouse') {
      this.abierto.set(true);
    }
  }

  protected alSalir(evento: PointerEvent): void {
    if (this.modo() === 'hover' && this.puedeHover && evento.pointerType === 'mouse') {
      this.abierto.set(false);
    }
  }

  protected alTocar(): void {
    if (this.modo() === 'hover' && !this.puedeHover) {
      this.abierto.update((abierto) => !abierto);
    }
  }

  protected alternar(): void {
    this.abierto.update((abierto) => !abierto);
  }

  private async iniciar(): Promise<void> {
    try {
      // Three.js se descarga solo cuando hace falta, fuera del paquete inicial.
      const { EscenaColchon } = await import('../../three/escena-colchon');
      if (this.destruido) {
        return;
      }
      const escena = new EscenaColchon(this.lienzo().nativeElement, this.escenario().nativeElement);
      escena.onEtiquetas((posiciones) => this.moverEtiquetas(posiciones));
      escena.setModoScroll(this.modo() === 'scroll');
      escena.setCapas(this.capas());
      if (this.modo() === 'scroll') {
        escena.setProgreso(this.progresoPendiente);
      } else {
        escena.setAbierto(this.abierto());
      }
      this.escena = escena;
      this.estado.set('listo');
    } catch {
      this.estado.set('sin-webgl');
    }
  }

  /** Se llama en cada cuadro: mueve las etiquetas sin pasar por la detección de cambios. */
  private moverEtiquetas(posiciones: PosicionEtiqueta[]): void {
    const elementos = this.etiquetas();
    posiciones.forEach((posicion, i) => {
      const elemento = elementos[i]?.nativeElement;
      if (elemento) {
        elemento.style.transform = `translate3d(${posicion.x.toFixed(1)}px, ${posicion.y.toFixed(1)}px, 0)`;
        elemento.style.opacity = posicion.opacidad.toFixed(3);
      }
    });
  }
}

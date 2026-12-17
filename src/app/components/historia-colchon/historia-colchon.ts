import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CAPAS_EXPLOSIONADO } from '../../data/capas-explosionado';
import { capaActiva } from '../../three/coreografia-explosion';
import { ProgresoScroll } from '../../three/progreso-scroll';
import { progresoExplosion, TRAMO_INICIO } from '../../three/tramos-historia';
import { MattressExplodedViewerComponent } from '../visor-explosionado/visor-explosionado';

/**
 * Sección "Así es un colchón por dentro": mientras se recorre, el colchón 3D queda fijo y el
 * scroll lo va abriendo capa por capa, con el nombre de cada capa en grande a la izquierda.
 */
@Component({
  selector: 'app-historia-colchon',
  imports: [MattressExplodedViewerComponent],
  templateUrl: './historia-colchon.html',
  styleUrl: './historia-colchon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriaColchon {
  protected readonly capas = CAPAS_EXPLOSIONADO;
  /** -1 introducción; 0 a 4 la capa que se está separando (4 = resortes, al final). */
  protected readonly paso = signal(-1);

  private readonly seccion = viewChild.required<ElementRef<HTMLElement>>('seccion');
  private readonly visor = viewChild.required(MattressExplodedViewerComponent);
  private progreso?: ProgresoScroll;

  constructor() {
    afterNextRender(() => {
      if (typeof requestAnimationFrame === 'function') {
        this.progreso = new ProgresoScroll(this.seccion().nativeElement, (p) => this.alAvanzar(p));
      }
    });
    inject(DestroyRef).onDestroy(() => this.progreso?.destruir());
  }

  /** Se llama como mucho una vez por cuadro durante el scroll. */
  private alAvanzar(progreso: number): void {
    this.visor().setProgreso(progreso);
    const paso =
      progreso < TRAMO_INICIO ? -1 : Math.max(0, capaActiva(progresoExplosion(progreso)));
    if (paso !== this.paso()) {
      this.paso.set(paso);
    }
  }
}

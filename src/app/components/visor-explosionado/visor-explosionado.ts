import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { CAPAS_EXPLOSIONADO } from '../../data/capas-explosionado';
import type { EscenaExplosionada } from '../../three/escena-explosionada';

type EstadoVisor = 'cargando' | 'listo' | 'sin-webgl';

/**
 * Colchón Nuevo Renacer en vista explosionada. No es un video: es una escena 3D que se abre
 * capa por capa según el avance del scroll que le pasa la sección con `setProgreso`.
 */
@Component({
  selector: 'app-visor-explosionado',
  templateUrl: './visor-explosionado.html',
  styleUrl: './visor-explosionado.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MattressExplodedViewerComponent implements OnDestroy {
  protected readonly estado = signal<EstadoVisor>('cargando');
  /** El aviso "Arrastra para girar" se oculta la primera vez que se gira el colchón. */
  protected readonly yaGiro = signal(false);
  protected readonly descripcion = `Colchón Nuevo Renacer en 3D que se abre por capas. De arriba hacia abajo: ${CAPAS_EXPLOSIONADO.map((c) => c.nombre).join(', ')}.`;

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvasRef');
  private readonly escenario = viewChild.required<ElementRef<HTMLElement>>('escenario');

  private escena?: EscenaExplosionada;
  private destruido = false;
  private progresoPendiente = 0;
  private readonly reducirMovimiento =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    // Three.js solo existe en el navegador: se inicia después del primer render (sin SSR).
    afterNextRender(() => void this.iniciar());
  }

  /**
   * Avance del scroll (0 a 1). Se llama en cada evento de scroll, así que va directo a la
   * escena sin pasar por la detección de cambios.
   */
  setProgreso(progreso: number): void {
    this.progresoPendiente = progreso;
    this.escena?.setProgreso(progreso);
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.escena?.destruir();
    this.escena = undefined;
  }

  private async iniciar(): Promise<void> {
    try {
      // Three.js se descarga aparte, solo cuando hace falta.
      const { EscenaExplosionada } = await import('../../three/escena-explosionada');
      if (this.destruido) {
        return;
      }
      this.escena = new EscenaExplosionada(
        this.canvasRef().nativeElement,
        this.escenario().nativeElement,
        this.reducirMovimiento,
        () => this.yaGiro.set(true),
      );
      this.escena.setProgreso(this.progresoPendiente);
      this.estado.set('listo');
    } catch {
      this.estado.set('sin-webgl');
    }
  }
}

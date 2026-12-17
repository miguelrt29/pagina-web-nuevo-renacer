import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import type { EscenaProductos, ModeloEscena } from '../../three/escena-productos';

type EstadoVisor = 'cargando' | 'listo' | 'sin-webgl';

/**
 * Colchón del catálogo en 3D: se gira 360° arrastrándolo. Cambia de modelo con una vuelta
 * y un fundido, y se ensancha o angosta según la medida elegida.
 */
@Component({
  selector: 'app-visor-producto',
  templateUrl: './visor-producto.html',
  styleUrl: './visor-producto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisorProducto implements OnDestroy {
  readonly modelo = input.required<ModeloEscena>();
  /** 1 si se avanzó en la lista de modelos, -1 si se retrocedió: da el sentido de la vuelta. */
  readonly sentido = input(1);
  readonly anchoCm = input(140);
  readonly descripcion = input('');

  protected readonly estado = signal<EstadoVisor>('cargando');
  protected readonly yaGiro = signal(false);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly escenario = viewChild.required<ElementRef<HTMLElement>>('escenario');
  private readonly escena = signal<EscenaProductos | undefined>(undefined);
  private destruido = false;
  private readonly reducirMovimiento =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    afterNextRender(() => void this.iniciar());
    effect(() => {
      const escena = this.escena();
      const modelo = this.modelo();
      const sentido = this.sentido();
      void escena?.mostrar(modelo, sentido);
    });
    effect(() => this.escena()?.setAncho(this.anchoCm()));
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.escena()?.destruir();
  }

  private async iniciar(): Promise<void> {
    try {
      const { EscenaProductos } = await import('../../three/escena-productos');
      if (this.destruido) {
        return;
      }
      this.escena.set(
        new EscenaProductos(
          this.canvasRef().nativeElement,
          this.escenario().nativeElement,
          this.reducirMovimiento,
          () => this.yaGiro.set(true),
        ),
      );
      this.estado.set('listo');
    } catch {
      this.estado.set('sin-webgl');
    }
  }
}

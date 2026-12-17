import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { Parallax } from '../../three/parallax';

/** Franja a todo el ancho con la foto del Quindío al amanecer: palmas de cera y cafetales. */
@Component({
  selector: 'app-banda-quindio',
  templateUrl: './banda-quindio.html',
  styleUrl: './banda-quindio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BandaQuindio {
  private readonly seccion = viewChild.required<ElementRef<HTMLElement>>('seccion');
  private readonly fondo = viewChild.required<ElementRef<HTMLElement>>('fondo');
  private parallax?: Parallax;

  constructor() {
    afterNextRender(() => {
      this.parallax = new Parallax(
        this.seccion().nativeElement,
        () => [this.fondo().nativeElement],
        0.5,
      );
    });
    inject(DestroyRef).onDestroy(() => this.parallax?.destruir());
  }
}

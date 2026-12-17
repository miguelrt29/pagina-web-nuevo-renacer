import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  viewChildren,
} from '@angular/core';
import { Parallax } from '../../three/parallax';

interface Palma {
  x: number;
  base: number;
  escala: number;
}

interface Mata {
  x: number;
  y: number;
  r: number;
}

/**
 * Profundidad de cada capa, de atrás hacia adelante. Cuanto más atrás, más acompaña al scroll
 * (se mueve menos en pantalla). El primer plano no se desplaza.
 */
const PROFUNDIDAD = {
  cielo: 0.35,
  lejana: 0.28,
  media: 0.2,
  niebla: 0.14,
  palmas: 0.08,
  cafetal: 0,
} as const;

// Palmas de cera: altas y delgadas, agrupadas a los lados para dejar libre el sol.
const PALMAS: Palma[] = [
  { x: 150, base: 772, escala: 0.95 },
  { x: 265, base: 788, escala: 0.72 },
  { x: 470, base: 764, escala: 1.12 },
  { x: 600, base: 784, escala: 0.66 },
  { x: 1170, base: 776, escala: 1.02 },
  { x: 1285, base: 790, escala: 0.8 },
  { x: 1385, base: 768, escala: 0.92 },
];

/** Hileras de cafetal en el primer plano, siguiendo la curva de las lomas. */
function crearMatas(): Mata[] {
  const matas: Mata[] = [];
  const hileras = [
    { y: 838, r: 9, paso: 34, fase: 0 },
    { y: 866, r: 11, paso: 40, fase: 17 },
    { y: 900, r: 13, paso: 46, fase: 8 },
  ];
  for (const hilera of hileras) {
    for (let x = -20 + hilera.fase; x < 1460; x += hilera.paso) {
      const ondulacion = Math.sin(x / 210) * 14 + Math.sin(x / 90) * 4;
      matas.push({ x, y: hilera.y + ondulacion, r: hilera.r });
    }
  }
  return matas;
}

let contador = 0;

@Component({
  selector: 'app-paisaje-quindio',
  templateUrl: './paisaje-quindio.html',
  styleUrl: './paisaje-quindio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.paisaje--banda]': "variante() === 'banda'",
  },
})
export class PaisajeQuindio {
  /** `hero`: portada a pantalla completa. `banda`: franja intermedia, espejada y con menos parallax. */
  readonly variante = input<'hero' | 'banda'>('hero');

  /** Prefijo único para los id del SVG (degradados, filtros, símbolos), porque hay dos paisajes. */
  protected readonly id = `paisaje-${++contador}`;
  protected readonly palmas = PALMAS;
  protected readonly matas = crearMatas();
  protected readonly profundidad = PROFUNDIDAD;

  private readonly capas = viewChildren<ElementRef<HTMLElement>>('capa');
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);
  private parallax?: Parallax;

  constructor() {
    afterNextRender(() => {
      this.parallax = new Parallax(
        this.anfitrion.nativeElement,
        () => this.capas().map((capa) => capa.nativeElement),
        this.variante() === 'banda' ? 0.5 : 1,
      );
    });
    inject(DestroyRef).onDestroy(() => this.parallax?.destruir());
  }
}

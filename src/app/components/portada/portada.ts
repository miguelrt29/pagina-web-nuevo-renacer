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
import { Parallax } from '../../three/parallax';

/**
 * Video del pájaro aterrizando sobre el colchón en la colina (Gemini), sin audio, en H.264 con
 * faststart. El original es de 1280 × 720: se escaló con lanczos y un afinado suave a 1920 px para
 * escritorio y a 1080 px para celular, con calidad alta (CRF 19) para que no pierda detalle.
 * El primer cuadro es la imagen inicial: el video aparece encima sin salto.
 */
const VIDEO = {
  escritorio: 'video/pajaro-colina-1920.mp4',
  celular: 'video/pajaro-colina-1080.mp4',
  inicio: 'video/pajaro-colina-inicio.webp',
  final: 'video/pajaro-colina-final.webp',
  ancho: 1920,
  alto: 1080,
  alt: 'Colchón Nuevo Renacer sobre el pasto en una colina del Quindío al amanecer, con palmas de cera, cafetales entre la niebla y un pájaro posado encima.',
};

@Component({
  selector: 'app-portada',
  templateUrl: './portada.html',
  styleUrl: './portada.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Portada {
  protected readonly video = VIDEO;
  /** Imagen fija bajo el video: primer cuadro, o el último (pájaro ya posado) si no se reproduce. */
  protected readonly imagen = signal(VIDEO.inicio);
  /** El video ya está reproduciéndose: aparece encima de la imagen. */
  protected readonly reproduciendo = signal(false);

  private readonly seccion = viewChild.required<ElementRef<HTMLElement>>('seccion');
  private readonly capaFondo = viewChild.required<ElementRef<HTMLElement>>('capaFondo');
  private readonly reproductor = viewChild.required<ElementRef<HTMLVideoElement>>('reproductor');
  private parallax?: Parallax;

  constructor() {
    afterNextRender(() => {
      this.parallax = new Parallax(this.seccion().nativeElement, () => [this.capaFondo().nativeElement]);
      this.iniciarVideo();
    });
    inject(DestroyRef).onDestroy(() => this.parallax?.destruir());
  }

  /** Lo marca el evento `playing` del video. */
  protected alReproducir(): void {
    this.reproduciendo.set(true);
  }

  /**
   * El video solo se carga si la persona no pidió menos movimiento ni ahorro de datos; si no,
   * se muestra el último cuadro. En celular se usa la versión liviana.
   */
  private iniciarVideo(): void {
    const consulta = (q: string) => typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
    const ahorroDatos = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (consulta('(prefers-reduced-motion: reduce)') || ahorroDatos || typeof window.matchMedia !== 'function') {
      this.imagen.set(VIDEO.final);
      return;
    }
    const reproductor = this.reproductor().nativeElement;
    reproductor.muted = true;
    reproductor.src = consulta('(max-width: 767.98px)') ? VIDEO.celular : VIDEO.escritorio;
    reproductor.play().catch(() => this.imagen.set(VIDEO.final));
  }
}

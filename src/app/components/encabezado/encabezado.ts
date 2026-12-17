import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { enlaceWhatsApp, WHATSAPP_NUMERO } from '../../data/contacto';
import { Logo } from '../logo/logo';
import { PajarosPosados } from '../pajaros-posados/pajaros-posados';

@Component({
  selector: 'app-encabezado',
  imports: [Logo, PajarosPosados],
  templateUrl: './encabezado.html',
  styleUrl: './encabezado.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Encabezado {
  protected readonly enlaceCotizar = enlaceWhatsApp(
    'Hola, quiero cotizar un colchón de Nuevo Renacer.',
  );
  protected readonly abreWhatsApp = WHATSAPP_NUMERO !== '';
  /** Más translúcida sobre la portada; más opaca cuando la portada sale de la vista. */
  protected readonly solido = signal(false);
  protected readonly enlaces = [
    { id: 'colchones', texto: 'Colchones', pajaro: 'pechirrojo' },
    { id: 'productos', texto: 'Productos', pajaro: null },
    { id: 'pajaros', texto: 'Los pájaros', pajaro: 'barranquero' },
    { id: 'contacto', texto: 'Contacto', pajaro: 'colibri' },
  ] as const;
  /** Sección del menú que está en pantalla; se marca con el subrayado dorado. */
  protected readonly activa = signal<string | null>(null);

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      const portada = document.getElementById('inicio');
      if (!portada || typeof IntersectionObserver !== 'function') {
        this.solido.set(true);
        return;
      }
      // Se vuelve sólido cuando quedan menos de 80px de portada bajo el encabezado.
      const observador = new IntersectionObserver(
        ([entrada]) => this.solido.set(!entrada.isIntersecting),
        { rootMargin: '-80px 0px 0px 0px' },
      );
      observador.observe(portada);
      destruir.onDestroy(() => observador.disconnect());

      // La sección activa es la que cruza la franja central de la pantalla.
      const secciones = this.enlaces
        .map((enlace) => document.getElementById(enlace.id))
        .filter((seccion): seccion is HTMLElement => seccion !== null);
      const vigia = new IntersectionObserver(
        (entradas) => {
          for (const entrada of entradas) {
            if (entrada.isIntersecting) {
              this.activa.set(entrada.target.id);
            } else if (this.activa() === entrada.target.id) {
              this.activa.set(null);
            }
          }
        },
        { rootMargin: '-45% 0px -50% 0px' },
      );
      secciones.forEach((seccion) => vigia.observe(seccion));
      destruir.onDestroy(() => vigia.disconnect());
    });
  }
}

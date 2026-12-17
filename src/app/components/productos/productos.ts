import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { enlaceWhatsApp, WHATSAPP_NUMERO } from '../../data/contacto';
import { PRODUCTOS } from '../../data/productos.data';
import type { MedidaProducto, Producto } from '../../models/producto.model';
import { VisorProducto } from '../visor-producto/visor-producto';

const PESOS = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/**
 * Catálogo: un colchón grande en 3D que se gira 360°, su ficha con precio por medida
 * y un selector con los modelos a la venta.
 */
@Component({
  selector: 'app-productos',
  imports: [VisorProducto],
  templateUrl: './productos.html',
  styleUrl: './productos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Productos {
  protected readonly productos = PRODUCTOS;
  protected readonly indice = signal(0);
  /** Sentido del último cambio de modelo, para que el 3D gire hacia ese lado. */
  protected readonly sentido = signal(1);
  /** La medida se guarda por nombre: al cambiar de modelo se conserva la que eligió el cliente. */
  protected readonly nombreMedida = signal<MedidaProducto['nombre']>('Doble');
  /** Se activa cuando la sección entra en pantalla: dispara la entrada escalonada. */
  protected readonly visible = signal(false);

  protected readonly producto = computed(() => this.productos[this.indice()]);
  protected readonly medida = computed(
    () =>
      this.producto().medidas.find((m) => m.nombre === this.nombreMedida()) ??
      this.producto().medidas[0],
  );
  protected readonly modelo = computed(() => {
    const p = this.producto();
    return { id: p.id, tela: p.tela, altoCm: p.alto, pajaro: p.id };
  });
  protected readonly descripcion3d = computed(
    () =>
      `${this.producto().nombre} en 3D, con su pájaro posado en el borde. Arrástralo para verlo por todos los lados.`,
  );
  protected readonly enlaceCotizar = computed(() =>
    enlaceWhatsApp(
      `Hola, quiero cotizar el colchón ${this.producto().nombre} en medida ${this.medida().nombre} (${this.medida().ancho} x ${this.medida().largo} cm).`,
    ),
  );
  protected readonly abreWhatsApp = WHATSAPP_NUMERO !== '';

  private readonly seccion = viewChild.required<ElementRef<HTMLElement>>('seccion');

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver !== 'function') {
        this.visible.set(true);
        return;
      }
      const observador = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            this.visible.set(true);
            observador.disconnect();
          }
        },
        { threshold: 0.2 },
      );
      observador.observe(this.seccion().nativeElement);
      destruir.onDestroy(() => observador.disconnect());
    });
  }

  protected elegir(i: number): void {
    if (i === this.indice()) {
      return;
    }
    this.sentido.set(i > this.indice() ? 1 : -1);
    this.indice.set(i);
  }

  protected precio(valor: number): string {
    return PESOS.format(valor);
  }

  protected desde(p: Producto): string {
    return PESOS.format(Math.min(...p.medidas.map((m) => m.precio)));
  }
}

import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { enlaceWhatsApp, WHATSAPP_NUMERO } from '../../data/contacto';
import { SeleccionColchon } from '../../services/seleccion-colchon';

/** Ficha del modelo elegido en la historia, con el botón para cotizarlo. */
@Component({
  selector: 'app-vitrina',
  templateUrl: './vitrina.html',
  styleUrl: './vitrina.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Vitrina {
  private readonly seleccion = inject(SeleccionColchon);

  /** Lista de un solo elemento: al cambiar de modelo la ficha se vuelve a crear y entra con un fundido. */
  protected readonly fichaActual = computed(() => [this.seleccion.seleccionado()]);

  protected readonly enlaceCotizar = computed(() =>
    enlaceWhatsApp(`Hola, quiero cotizar el colchón ${this.seleccion.seleccionado().nombre} de Nuevo Renacer.`),
  );
  protected readonly abreWhatsApp = WHATSAPP_NUMERO !== '';
}

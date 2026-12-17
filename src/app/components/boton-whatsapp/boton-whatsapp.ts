import { ChangeDetectionStrategy, Component } from '@angular/core';
import { enlaceWhatsApp, WHATSAPP_NUMERO } from '../../data/contacto';

/** Botón flotante de WhatsApp, siempre abajo a la derecha. */
@Component({
  selector: 'app-boton-whatsapp',
  templateUrl: './boton-whatsapp.html',
  styleUrl: './boton-whatsapp.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotonWhatsapp {
  protected readonly hayWhatsApp = WHATSAPP_NUMERO !== '';
  protected readonly enlace = enlaceWhatsApp(
    'Hola, vi la página de Nuevo Renacer y quiero información sobre los colchones.',
  );
}

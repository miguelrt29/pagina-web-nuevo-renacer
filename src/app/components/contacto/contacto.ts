import { ChangeDetectionStrategy, Component } from '@angular/core';
import { enlaceWhatsApp, WHATSAPP_NUMERO } from '../../data/contacto';

@Component({
  selector: 'app-contacto',
  templateUrl: './contacto.html',
  styleUrl: './contacto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contacto {
  protected readonly hayWhatsApp = WHATSAPP_NUMERO !== '';
  protected readonly enlace = enlaceWhatsApp('Hola, quiero cotizar un colchón de Nuevo Renacer.');
}

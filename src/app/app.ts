import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BandaQuindio } from './components/banda-quindio/banda-quindio';
import { BotonWhatsapp } from './components/boton-whatsapp/boton-whatsapp';
import { Contacto } from './components/contacto/contacto';
import { Encabezado } from './components/encabezado/encabezado';
import { HistoriaColchon } from './components/historia-colchon/historia-colchon';
import { Pajaros } from './components/pajaros/pajaros';
import { Pie } from './components/pie/pie';
import { Productos } from './components/productos/productos';
import { Portada } from './components/portada/portada';
import { Vitrina } from './components/vitrina/vitrina';

@Component({
  selector: 'app-root',
  imports: [
    Encabezado,
    Portada,
    HistoriaColchon,
    Productos,
    Vitrina,
    BandaQuindio,
    Pajaros,
    Contacto,
    Pie,
    BotonWhatsapp,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COLCHONES } from '../../data/colchones.data';
import { Colchon } from '../../models/colchon.model';

/** Orden de esta sección: alterna colores cálidos y fríos para que dos azules no queden juntos. */
const ORDEN: Colchon['id'][] = ['pechirrojo', 'barranquero', 'toche', 'colibri'];

@Component({
  selector: 'app-pajaros',
  templateUrl: './pajaros.html',
  styleUrl: './pajaros.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pajaros {
  protected readonly colchones = ORDEN.map((id) => COLCHONES.find((c) => c.id === id)!);
}

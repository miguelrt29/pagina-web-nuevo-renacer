import { computed, Injectable, signal } from '@angular/core';
import { COLCHONES } from '../data/colchones.data';
import { Colchon } from '../models/colchon.model';

/** Modelo de colchón elegido; lo comparten la historia por scroll y la ficha. */
@Injectable({ providedIn: 'root' })
export class SeleccionColchon {
  readonly colchones = COLCHONES;
  private readonly actual = signal<Colchon>(COLCHONES[COLCHONES.length - 1]);

  readonly seleccionado = this.actual.asReadonly();
  readonly capas = computed(() => this.actual().capas);

  elegir(colchon: Colchon): void {
    this.actual.set(colchon);
  }
}

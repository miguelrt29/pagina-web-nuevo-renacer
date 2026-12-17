/** Capas del colchón de la vista explosionada, de arriba hacia abajo. */
export interface CapaExplosionada {
  nombre: string;
  descripcion: string;
}

export const CAPAS_EXPLOSIONADO: CapaExplosionada[] = [
  {
    nombre: 'Cubierta acolchada',
    descripcion: 'Tela transpirable con acolchado en rombos que recibe el cuerpo con suavidad.',
  },
  {
    nombre: 'Viscoelástica con gel',
    descripcion: 'Se adapta a tu forma y sus perforaciones dejan circular el aire fresco.',
  },
  {
    nombre: 'Transición ergonómica',
    descripcion: 'Sus canales reparten la presión entre la espuma de arriba y el soporte.',
  },
  {
    nombre: 'Núcleo de alta densidad',
    descripcion: 'Soporte firme que mantiene la espalda alineada y evita que el colchón se hunda.',
  },
  {
    nombre: 'Resortes ensacados',
    descripcion:
      'Cada resorte va en su propia bolsa: se mueven solos y no transmiten el movimiento.',
  },
];

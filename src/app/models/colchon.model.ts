export type TipoCapa = 'tela' | 'viscoelastica' | 'alta-densidad' | 'resortes';

export interface Capa {
  tipo: TipoCapa;
  nombre: string;
  descripcion: string;
  /** Grosor en unidades de la escena 3D (no en centímetros). */
  grosor: number;
}

/** Foto del pájaro en `public/imagenes/pajaros/`, en dos anchos: `<id>-480.webp` y `<id>-<ancho>.webp`. */
export interface FotoPajaro {
  /** Ancho y alto del archivo grande, en píxeles. */
  ancho: number;
  alto: number;
  alt: string;
}

export interface Pajaro {
  nombre: string;
  nota: string;
  foto: FotoPajaro;
}

export interface Colchon {
  /** También elige el color de acento: ver `src/app/estilos/_pajaros.scss`. */
  id: 'pechirrojo' | 'barranquero' | 'colibri' | 'toche';
  nombre: string;
  pajaro: Pajaro;
  resumen: string;
  firmeza: 'Suave' | 'Intermedio' | 'Firme';
  /** Capas de arriba hacia abajo. */
  capas: Capa[];
}

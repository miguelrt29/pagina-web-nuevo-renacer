import { Capa, Colchon } from '../models/colchon.model';

// DATOS DE EJEMPLO: reemplazar con los modelos, capas y firmezas reales de Nuevo Renacer.

const tela: Capa = {
  tipo: 'tela',
  nombre: 'Tela acolchada',
  descripcion: 'Recibe el cuerpo con suavidad y deja circular el aire.',
  grosor: 0.08,
};

const viscoelastica: Capa = {
  tipo: 'viscoelastica',
  nombre: 'Espuma viscoelástica',
  descripcion: 'Se adapta a la forma del cuerpo y reparte la presión.',
  grosor: 0.12,
};

const resortes: Capa = {
  tipo: 'resortes',
  nombre: 'Resortes',
  descripcion: 'Absorben el movimiento y dejan pasar el aire por dentro.',
  grosor: 0.24,
};

const altaDensidad = (grosor: number): Capa => ({
  tipo: 'alta-densidad',
  nombre: 'Espuma de alta densidad',
  descripcion: 'Da soporte firme y evita que el colchón se hunda.',
  grosor,
});

export const COLCHONES: Colchon[] = [
  {
    id: 'pechirrojo',
    nombre: 'Pechirrojo',
    pajaro: {
      nombre: 'Pechirrojo',
      nota: 'Pequeño, de pecho rojo encendido, se posa quieto en las cercas al amanecer.',
      foto: {
        ancho: 930,
        alto: 614,
        alt: 'Pechirrojo de pecho y corona rojo encendido y alas negras.',
      },
    },
    resumen: 'Firme y sencillo, para quien duerme mejor sobre una base que no cede.',
    firmeza: 'Firme',
    capas: [tela, altaDensidad(0.28)],
  },
  {
    id: 'barranquero',
    nombre: 'Barranquero',
    pajaro: {
      nombre: 'Barranquero',
      nota: 'Mueve la cola como un péndulo, despacio, sin afán.',
      foto: {
        ancho: 469,
        alto: 1084,
        alt: 'Barranquero de plumas verdes y corona azul turquesa, con su larga cola terminada en raquetas.',
      },
    },
    resumen: 'Acoge y sostiene a la vez: espuma que se adapta sobre una base firme.',
    firmeza: 'Intermedio',
    capas: [tela, viscoelastica, altaDensidad(0.18)],
  },
  {
    id: 'colibri',
    nombre: 'Colibrí',
    pajaro: {
      nombre: 'Colibrí',
      nota: 'Colombia tiene una de las mayores variedades de colibríes del mundo.',
      foto: {
        ancho: 520,
        alto: 580,
        alt: 'Colibrí azul en pleno vuelo, con las alas abiertas.',
      },
    },
    resumen: 'Resortes que dejan respirar el colchón y no transmiten el movimiento.',
    firmeza: 'Intermedio',
    capas: [tela, resortes, altaDensidad(0.08)],
  },
  {
    id: 'toche',
    nombre: 'Toche',
    pajaro: {
      nombre: 'Toche',
      nota: 'De plumaje amarillo intenso y canto melodioso.',
      foto: {
        ancho: 583,
        alto: 1036,
        alt: 'Toche de cabeza y pecho amarillo intenso y cuerpo negro.',
      },
    },
    resumen: 'El más completo: todas las capas juntas para un descanso suave y sostenido.',
    firmeza: 'Suave',
    capas: [tela, viscoelastica, resortes, altaDensidad(0.08)],
  },
];

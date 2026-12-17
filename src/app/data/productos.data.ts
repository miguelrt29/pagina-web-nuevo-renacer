import type { Producto } from '../models/producto.model';

const RUTA = 'imagenes/productos';

/**
 * Catálogo de la sección "Nuestros colchones".
 * OJO: precios, medidas, materiales y garantías son DATOS DE EJEMPLO.
 * Cámbialos por los reales de la tienda antes de publicar.
 */
export const PRODUCTOS: Producto[] = [
  {
    id: 'buho',
    nombre: 'Búho de anteojos',
    lema: 'Firme y elegante, para quien duerme profundo.',
    descripcion:
      'Tela negra acolchada con costuras en onda y núcleo de resortes ensacados que sostienen cada parte del cuerpo por separado.',
    firmeza: 'Firme',
    alto: 30,
    materiales: ['Resortes ensacados', 'Espuma de alta densidad', 'Tela acolchada antialérgica'],
    garantia: '5 años',
    medidas: [
      { nombre: 'Sencillo', ancho: 100, largo: 190, precio: 890000 },
      { nombre: 'Semidoble', ancho: 120, largo: 190, precio: 1050000 },
      { nombre: 'Doble', ancho: 140, largo: 190, precio: 1190000 },
      { nombre: 'Queen', ancho: 160, largo: 190, precio: 1450000 },
      { nombre: 'King', ancho: 200, largo: 200, precio: 1790000 },
    ],
    tela: {
      arriba: `${RUTA}/buho-arriba.webp`,
      lado: `${RUTA}/buho-lado.webp`,
      ribete: 0x24222a,
      brillo: 0.55,
    },
    alt: 'Colchón Búho de anteojos, tela negra acolchada',
  },
  {
    id: 'pechirrojo',
    nombre: 'Línea Pechirrojo',
    lema: 'El equilibrio justo entre suave y firme.',
    descripcion:
      'Tela gris claro con flores y ribete blanco. Resortes con espuma de transición para un descanso intermedio todas las noches.',
    firmeza: 'Intermedio',
    alto: 26,
    materiales: ['Resortes Bonnell', 'Espuma de transición', 'Tela floral jacquard'],
    garantia: '3 años',
    medidas: [
      { nombre: 'Sencillo', ancho: 100, largo: 190, precio: 650000 },
      { nombre: 'Semidoble', ancho: 120, largo: 190, precio: 760000 },
      { nombre: 'Doble', ancho: 140, largo: 190, precio: 850000 },
      { nombre: 'Queen', ancho: 160, largo: 190, precio: 1050000 },
      { nombre: 'King', ancho: 200, largo: 200, precio: 1290000 },
    ],
    tela: {
      arriba: `${RUTA}/pechirrojo-arriba.webp`,
      lado: `${RUTA}/pechirrojo-lado.webp`,
      ribete: 0xf4f4f2,
      brillo: 0.35,
    },
    alt: 'Colchón Línea Pechirrojo, tela gris claro con flores',
  },
  {
    id: 'carcajada',
    nombre: 'Carcajada',
    lema: 'Suave como un abrazo, para levantarse sonriendo.',
    descripcion:
      'Tela gris con flores blancas acolchada en rombos. Espuma de alta densidad que abraza el cuerpo sin hundirse.',
    firmeza: 'Suave',
    alto: 24,
    materiales: ['Espuma de alta densidad', 'Capa de confort', 'Tela floral acolchada'],
    garantia: '2 años',
    medidas: [
      { nombre: 'Sencillo', ancho: 100, largo: 190, precio: 520000 },
      { nombre: 'Semidoble', ancho: 120, largo: 190, precio: 610000 },
      { nombre: 'Doble', ancho: 140, largo: 190, precio: 690000 },
      { nombre: 'Queen', ancho: 160, largo: 190, precio: 850000 },
      { nombre: 'King', ancho: 200, largo: 200, precio: 1050000 },
    ],
    tela: {
      arriba: `${RUTA}/carcajada-arriba.webp`,
      lado: `${RUTA}/carcajada-lado.webp`,
      ribete: 0xf4f4f2,
      brillo: 0.45,
    },
    alt: 'Colchón Carcajada, tela gris con flores blancas',
  },
];

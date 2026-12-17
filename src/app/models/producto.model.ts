import type { TelaProducto } from '../three/colchon-producto';

/** Una medida a la venta y su precio en pesos colombianos. */
export interface MedidaProducto {
  nombre: 'Sencillo' | 'Semidoble' | 'Doble' | 'Queen' | 'King';
  /** Ancho x largo en centímetros. */
  ancho: number;
  largo: number;
  precio: number;
}

export interface Producto {
  id: 'buho' | 'pechirrojo' | 'carcajada';
  nombre: string;
  /** Frase corta bajo el nombre. */
  lema: string;
  descripcion: string;
  firmeza: 'Suave' | 'Intermedio' | 'Firme';
  /** Alto del colchón en centímetros (también da el alto del modelo 3D). */
  alto: number;
  materiales: string[];
  garantia: string;
  medidas: MedidaProducto[];
  /** Telas para el modelo 3D, sacadas de la foto del producto. */
  tela: TelaProducto;
  /** Texto alternativo de la miniatura del selector. */
  alt: string;
}

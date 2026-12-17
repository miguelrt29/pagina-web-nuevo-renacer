/**
 * Dibujos planos de los pájaros del catálogo, en el estilo de los pajaritos del menú.
 * Cada pájaro mira a la izquierda y tiene tres poses: posado, ala arriba y ala abajo.
 * Se dibujan en un lienzo de TAMANO x TAMANO con las patas en el borde de abajo.
 */
export type EspeciePajaro = 'buho' | 'pechirrojo' | 'carcajada';
export type PosePajaro = 'posado' | 'alaArriba' | 'alaAbajo';

export const TAMANO = 256;

type Ctx = CanvasRenderingContext2D;

function elipse(
  ctx: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  giro: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, giro, 0, Math.PI * 2);
  ctx.fill();
}

function circulo(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  elipse(ctx, x, y, r, r, 0, color);
}

function poligono(ctx: Ctx, puntos: number[], color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(puntos[0], puntos[1]);
  for (let i = 2; i < puntos.length; i += 2) {
    ctx.lineTo(puntos[i], puntos[i + 1]);
  }
  ctx.closePath();
  ctx.fill();
}

/** Patas: largas y con dedos si está posado, recogidas si vuela. */
function patas(
  ctx: Ctx,
  xs: number[],
  desde: number,
  pose: PosePajaro,
  color: string,
  suelo = TAMANO - 6,
): void {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  for (const x of xs) {
    ctx.beginPath();
    if (pose === 'posado') {
      ctx.moveTo(x, desde);
      ctx.lineTo(x, suelo);
      ctx.moveTo(x - 12, suelo + 1);
      ctx.lineTo(x + 8, suelo + 1);
    } else {
      ctx.moveTo(x, desde);
      ctx.lineTo(x + 12, desde + 14);
    }
    ctx.stroke();
  }
}

/**
 * Ala anclada en el hombro. Plegada sigue la espalda; arriba y abajo es el aleteo.
 * `largo` y `ancho` dan su tamaño; `plumas` es el color de las puntas.
 */
function ala(
  ctx: Ctx,
  hombroX: number,
  hombroY: number,
  largo: number,
  ancho: number,
  pose: PosePajaro,
  color: string,
  plumas: string,
  plegada = 0.42,
): void {
  const angulo = pose === 'posado' ? plegada : pose === 'alaArriba' ? -1.15 : 0.95;
  const extendida = pose === 'posado' ? 1 : 1.25;
  ctx.save();
  ctx.translate(hombroX, hombroY);
  ctx.rotate(angulo);
  const l = largo * extendida;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-ancho * 0.2, 0);
  ctx.quadraticCurveTo(l * 0.45, -ancho, l, -ancho * 0.15);
  ctx.quadraticCurveTo(l * 0.55, ancho * 0.75, -ancho * 0.2, ancho * 0.45);
  ctx.closePath();
  ctx.fill();
  // Puntas de las plumas, más oscuras.
  ctx.fillStyle = plumas;
  ctx.beginPath();
  ctx.moveTo(l * 0.62, -ancho * 0.55);
  ctx.quadraticCurveTo(l * 0.9, -ancho * 0.45, l, -ancho * 0.15);
  ctx.quadraticCurveTo(l * 0.8, ancho * 0.3, l * 0.6, ancho * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function pechirrojo(ctx: Ctx, pose: PosePajaro): void {
  const espalda = '#4b3f3b';
  const rojo = '#ff3b1f';
  // Pájaro pequeño: se baja para que las patas queden cortas.
  ctx.translate(0, 26);
  // Cola
  poligono(ctx, [150, 170, 212, 196, 206, 212, 146, 190], '#2f2826');
  patas(ctx, [112, 132], 196, pose, '#2a2422', TAMANO - 32);
  // Cuerpo con pecho rojo
  elipse(ctx, 124, 162, 48, 40, -0.25, espalda);
  elipse(ctx, 104, 172, 34, 32, -0.2, rojo);
  if (pose === 'posado') {
    ala(ctx, 122, 146, 72, 26, pose, '#3a302d', '#221c1a', 0.55);
  }
  // Cabeza: corona roja y antifaz oscuro
  circulo(ctx, 90, 112, 30, rojo);
  poligono(ctx, [72, 109, 116, 106, 118, 118, 74, 119], '#2b2321');
  circulo(ctx, 82, 112, 5, '#0d0b0a');
  circulo(ctx, 80, 110, 1.6, '#ffffff');
  poligono(ctx, [62, 112, 38, 118, 62, 122], '#1c1716');
  if (pose !== 'posado') {
    ala(ctx, 122, 146, 72, 26, pose, '#3a302d', '#221c1a');
  }
}

function carcajada(ctx: Ctx, pose: PosePajaro): void {
  const crema = '#f3e6c4';
  const cafe = '#4a3526';
  // Cola larga con franjas blancas y negras
  ctx.save();
  ctx.translate(158, 176);
  ctx.rotate(0.42);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1d1714' : '#f1ece2';
    ctx.fillRect(i * 14, -11, 14, 22);
  }
  ctx.restore();
  patas(ctx, [114, 134], 200, pose, '#d9b44a');
  // Cuerpo: espalda café, pecho crema
  elipse(ctx, 126, 160, 46, 46, -0.35, cafe);
  elipse(ctx, 108, 168, 30, 38, -0.15, crema);
  if (pose === 'posado') {
    ala(ctx, 126, 136, 76, 28, pose, '#3e2c20', '#1f1712', 0.75);
  }
  // Cabeza crema grande con el antifaz negro hasta la nuca
  circulo(ctx, 96, 102, 34, crema);
  ctx.fillStyle = '#17110e';
  ctx.beginPath();
  ctx.moveTo(70, 98);
  ctx.quadraticCurveTo(100, 92, 132, 104);
  ctx.quadraticCurveTo(134, 122, 122, 132);
  ctx.quadraticCurveTo(108, 116, 74, 112);
  ctx.closePath();
  ctx.fill();
  circulo(ctx, 84, 102, 6, '#3b2416');
  circulo(ctx, 83, 101, 3, '#0a0807');
  circulo(ctx, 82, 99.5, 1.4, '#ffffff');
  // Pico ganchudo oscuro con la base amarilla
  poligono(ctx, [66, 100, 50, 104, 46, 114, 58, 110, 66, 112], '#2a2420');
  poligono(ctx, [66, 99, 72, 101, 72, 112, 66, 113], '#e7c14a');
  if (pose !== 'posado') {
    ala(ctx, 126, 136, 76, 28, pose, '#3e2c20', '#1f1712');
  }
}

function buho(ctx: Ctx, pose: PosePajaro): void {
  const cafe = '#3a2a20';
  const ocre = '#e9c46a';
  // Cola corta
  poligono(ctx, [142, 200, 176, 222, 168, 232, 138, 214], '#2c2019');
  patas(ctx, [114, 140], 214, pose, '#cfc3b0');
  // Cuerpo erguido: pecho ocre con banda café arriba
  elipse(ctx, 128, 168, 50, 60, -0.08, cafe);
  elipse(ctx, 124, 182, 38, 44, -0.05, ocre);
  elipse(ctx, 124, 140, 40, 16, -0.05, '#5a4030');
  if (pose === 'posado') {
    ala(ctx, 150, 140, 74, 30, pose, '#2d2119', '#18110c', 1.25);
  }
  if (pose !== 'posado') {
    // En vuelo el ala va detrás de la cabeza para no taparle la cara.
    ala(ctx, 160, 140, 80, 32, pose, '#2d2119', '#18110c');
  }
  // Cabeza redonda de frente, sin orejas, con los "anteojos" blancos
  circulo(ctx, 124, 86, 50, cafe);
  ctx.strokeStyle = '#f7f3ea';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const x of [104, 144]) {
    ctx.beginPath();
    ctx.arc(x, 86, 18, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  // Bigote blanco bajo el pico
  ctx.beginPath();
  ctx.moveTo(108, 112);
  ctx.quadraticCurveTo(124, 120, 140, 112);
  ctx.stroke();
  for (const x of [104, 144]) {
    circulo(ctx, x, 90, 12, '#f5c518');
    circulo(ctx, x, 90, 6, '#120d0a');
    circulo(ctx, x - 2, 87, 2, '#ffffff');
  }
  poligono(ctx, [118, 100, 130, 100, 124, 114], '#e8dcc2');
}

const DIBUJOS: Record<EspeciePajaro, (ctx: Ctx, pose: PosePajaro) => void> = {
  buho,
  pechirrojo,
  carcajada,
};

/** Dibuja la especie en la pose pedida sobre un lienzo nuevo. */
export function dibujarPajaro(especie: EspeciePajaro, pose: PosePajaro): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TAMANO;
  canvas.height = TAMANO;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    DIBUJOS[especie](ctx, pose);
  }
  return canvas;
}

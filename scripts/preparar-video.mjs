// Prepara el video de la portada (generado en Kling) para la web.
// Uso: node scripts/preparar-video.mjs
//
// Lee imagenes-originales/video/pajaro-aterriza.mp4 y escribe en public/video/:
// - pajaro-aterriza-1696.mp4 (escritorio, escalado x2) y pajaro-aterriza-848.mp4 (celular)
// - pajaro-aterriza-inicio.webp (poster: primer cuadro) y pajaro-aterriza-final.webp (último cuadro)
// Quita las marcas de agua de Kling, reduce ruido, afina bordes, recorta a DURACION y quita el audio.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';

const ENTRADA = 'imagenes-originales/video/pajaro-aterriza.mp4';
const SALIDA = 'public/video';
const DURACION = '10';

// Marcas de agua en el video original de 848x480:
// - "AI" arriba a la izquierda, sobre el cielo liso: se interpola (delogo).
// - "KlingAI 4.5 Preview" abajo a la derecha, sobre el pasto: se tapa con un parche del pasto que
//   queda justo encima, con bordes difuminados, porque delogo deja una mancha visible en esa textura.
const SIN_MARCAS =
  'delogo=x=17:y=16:w=37:h=36,split[base][fuente];' +
  '[fuente]crop=166:34:676:404,format=yuva420p,' +
  "geq=lum='p(X,Y)':cb='p(X,Y)':cr='p(X,Y)':a='255*min(1,min(min(X,W-1-X),min(Y,H-1-Y))/6)'[parche];" +
  '[base][parche]overlay=676:438';
const LIMPIEZA = `${SIN_MARCAS},hqdn3d=1.5:1.5:4:4`;

function correr(args) {
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
}

mkdirSync(SALIDA, { recursive: true });

const h264 = (crf) => [
  '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
  '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
];

// Escritorio: escalado x2 con Lanczos y un afinado suave.
correr([
  '-i', ENTRADA, '-t', DURACION,
  '-filter_complex', `${LIMPIEZA},scale=1696:960:flags=lanczos,unsharp=5:5:0.6:5:5:0.0`,
  ...h264(22), `${SALIDA}/pajaro-aterriza-1696.mp4`,
]);

// Celular: resolución original, más liviano.
correr([
  '-i', ENTRADA, '-t', DURACION,
  '-filter_complex', `${LIMPIEZA},unsharp=3:3:0.4:3:3:0.0`,
  ...h264(25), `${SALIDA}/pajaro-aterriza-848.mp4`,
]);

// Poster: primer cuadro, igual al inicio del video, para que no haya salto al empezar.
correr([
  '-i', `${SALIDA}/pajaro-aterriza-1696.mp4`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82',
  `${SALIDA}/pajaro-aterriza-inicio.webp`,
]);

// Último cuadro: el pájaro ya posado. Es la imagen fija con movimiento reducido o ahorro de datos.
correr([
  '-sseof', '-0.2', '-i', `${SALIDA}/pajaro-aterriza-1696.mp4`, '-frames:v', '1', '-update', '1',
  '-c:v', 'libwebp', '-quality', '82', `${SALIDA}/pajaro-aterriza-final.webp`,
]);

console.log('Video listo en public/video/');

// Prepara las imágenes de Nano Banana para la web.
// Uso: node scripts/preparar-imagenes.mjs
//
// Lee imagenes-originales/{paisaje,pajaros,colchones,ambiente}/ (png, jpg, webp) y escribe en
// public/imagenes/<carpeta>/<nombre>-<ancho>.webp (800, 1600 y 2400, sin ampliar). Los originales
// quedan fuera de public/ para no publicarlos y no se tocan.
// - Fondo verde plano (#00FF00): se vuelve transparente y se recortan los bordes vacíos.
//   No aplica a "ambiente" ni a la capa "cielo", que se usan completas.
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ORIGINALES = path.resolve('imagenes-originales');
const SALIDA = path.resolve('public/imagenes');
const CARPETAS = ['paisaje', 'pajaros', 'colchones', 'ambiente'];
const ANCHOS = [800, 1600, 2400];
const EXTENSIONES = new Set(['.png', '.jpg', '.jpeg', '.webp']);

/** Qué tan "verde croma" es un píxel: 0 nada, 1 verde puro. */
function verdor(r, g, b) {
  const exceso = g - Math.max(r, b);
  return Math.min(1, Math.max(0, (exceso - 40) / 90));
}

async function quitarVerde(entrada) {
  const { data, info } = await sharp(entrada).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const v = verdor(r, g, b);
    if (v > 0) {
      data[i + 3] = Math.round(data[i + 3] * (1 - v));
      // Quita el halo verde de los bordes semitransparentes.
      data[i + 1] = Math.min(g, Math.max(r, b));
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer()
    .then((png) => sharp(png).trim().png().toBuffer());
}

async function procesar(carpeta, archivo) {
  const entrada = path.join(ORIGINALES, carpeta, archivo);
  const nombre = path.parse(archivo).name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const conFondo = carpeta === 'ambiente' || nombre.includes('cielo');
  const base = conFondo ? await sharp(entrada).toBuffer() : await quitarVerde(entrada);
  const { width } = await sharp(base).metadata();
  const salida = path.join(SALIDA, carpeta);
  await mkdir(salida, { recursive: true });
  // Nunca se amplía: los anchos mayores que el original se reducen al original, sin repetir.
  const anchos = [...new Set(ANCHOS.map((ancho) => Math.min(ancho, width)))];
  for (const ancho of anchos) {
    const destino = path.join(salida, `${nombre}-${ancho}.webp`);
    const info = await sharp(base)
      .resize({ width: ancho, withoutEnlargement: true })
      .webp({ quality: 80, alphaQuality: 90 })
      .toFile(destino);
    console.log(`${path.relative(SALIDA, destino)}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} kB`);
  }
}

for (const carpeta of CARPETAS) {
  const archivos = await readdir(path.join(ORIGINALES, carpeta)).catch(() => []);
  for (const archivo of archivos) {
    if (EXTENSIONES.has(path.extname(archivo).toLowerCase())) {
      await procesar(carpeta, archivo);
    }
  }
}

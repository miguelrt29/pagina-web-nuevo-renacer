// Genera una imagen con Nano Banana (API de Gemini) y la guarda en public/imagenes/.
// Uso: GEMINI_API_KEY=... node scripts/generar-imagen.mjs <carpeta/nombre> "<prompt>" [modelo] [proporcion]
// Ejemplo: node scripts/generar-imagen.mjs paisaje/cielo "Dawn sky..." gemini-2.5-flash-image 16:9
// La clave se lee solo de la variable de entorno; nunca se escribe en el proyecto.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [destino, prompt, modelo = 'gemini-2.5-flash-image', proporcion] = process.argv.slice(2);
const clave = process.env.GEMINI_API_KEY;
if (!destino || !prompt || !clave) {
  console.error('Faltan datos: carpeta/nombre, prompt o GEMINI_API_KEY.');
  process.exit(1);
}

const cuerpo = {
  contents: [{ parts: [{ text: prompt }] }],
  generationConfig: {
    responseModalities: ['IMAGE'],
    ...(proporcion ? { imageConfig: { aspectRatio: proporcion } } : {}),
  },
};

const respuesta = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave },
    body: JSON.stringify(cuerpo),
  },
);
const datos = await respuesta.json();
if (!respuesta.ok) {
  console.error('Error de la API:', datos.error?.code, datos.error?.message);
  process.exit(1);
}

const partes = datos.candidates?.[0]?.content?.parts ?? [];
const imagen = partes.find((p) => p.inlineData?.data);
if (!imagen) {
  console.error('La respuesta no trajo imagen.', partes.map((p) => p.text).filter(Boolean).join(' '));
  process.exit(1);
}

const extension = imagen.inlineData.mimeType === 'image/jpeg' ? '.jpg' : '.png';
const archivo = path.resolve('public/imagenes', destino + extension);
await mkdir(path.dirname(archivo), { recursive: true });
await writeFile(archivo, Buffer.from(imagen.inlineData.data, 'base64'));
console.log(`Guardada: ${path.relative(process.cwd(), archivo)}`);

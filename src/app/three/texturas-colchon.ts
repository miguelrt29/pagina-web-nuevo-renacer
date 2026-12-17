import * as THREE from 'three';

/**
 * Texturas procedurales del colchón de la vista explosionada, dibujadas en canvas.
 * Todas usan una semilla fija: se ven siempre iguales y no hace falta descargar imágenes.
 */

function lienzo(ancho: number, alto = ancho): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo crear el contexto 2D para las texturas.');
  }
  return [canvas, ctx];
}

function aleatorio(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface OpcionesTextura {
  color?: boolean;
  repetir?: [number, number];
  anisotropia: number;
}

function textura(canvas: HTMLCanvasElement, opciones: OpcionesTextura): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  // Solo las imágenes de color van en sRGB; los relieves son datos y se dejan lineales.
  if (opciones.color) {
    t.colorSpace = THREE.SRGBColorSpace;
  }
  if (opciones.repetir) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...opciones.repetir);
  }
  t.anisotropy = opciones.anisotropia;
  return t;
}

/** Tela gris jaspeada de la funda: hilos claros y oscuros entrelazados. Color y relieve. */
export function texturasTejido(anisotropia: number): {
  color: THREE.Texture;
  relieve: THREE.Texture;
} {
  const tamano = 512;
  const [canvasColor, color] = lienzo(tamano);
  const [canvasRelieve, relieve] = lienzo(tamano);
  const azar = aleatorio(11);

  color.fillStyle = '#6a6d73';
  color.fillRect(0, 0, tamano, tamano);
  relieve.fillStyle = '#808080';
  relieve.fillRect(0, 0, tamano, tamano);

  // Tejido: filas de puntadas alternas, como un punto de jersey.
  const paso = 4;
  for (let y = 0; y < tamano; y += paso) {
    for (let x = 0; x < tamano; x += paso) {
      const alterno = (x / paso + y / paso) % 2 === 0;
      relieve.fillStyle = alterno ? '#a0a0a0' : '#606060';
      relieve.fillRect(x, y, paso, paso - 1);
    }
  }

  // Jaspeado: hilos más claros y más oscuros, cortos y horizontales.
  for (let i = 0; i < 2600; i++) {
    const x = azar() * tamano;
    const y = Math.floor(azar() * (tamano / 2)) * 2;
    const largo = 6 + azar() * 26;
    const claro = azar() > 0.5;
    color.fillStyle = claro
      ? `rgba(168, 172, 180, ${0.25 + azar() * 0.35})`
      : `rgba(40, 42, 46, ${0.2 + azar() * 0.35})`;
    color.fillRect(x, y, largo, 1.5);
  }

  return {
    color: textura(canvasColor, { color: true, repetir: [6, 6], anisotropia: anisotropia }),
    relieve: textura(canvasRelieve, { repetir: [6, 6], anisotropia: anisotropia }),
  };
}

/**
 * Cubierta acolchada: rombos con costuras hundidas y un botón en cada cruce.
 * Devuelve el color y la altura (blanco = alto); la altura sirve de desplazamiento y de relieve.
 * El borde queda bajo para que la superficie acolchada se asiente sobre la cubierta.
 */
export function texturasAcolchado(anisotropia: number): {
  color: THREE.Texture;
  altura: THREE.Texture;
} {
  const ancho = 1024;
  const alto = 820;
  const [canvasAltura, altura] = lienzo(ancho, alto);
  const [canvasColor, color] = lienzo(ancho, alto);

  // Altura: almohadillas suaves entre costuras.
  altura.fillStyle = '#ffffff';
  altura.fillRect(0, 0, ancho, alto);
  const columnas = 9;
  const filas = 7;
  const pasoX = ancho / columnas;
  const pasoY = alto / filas;

  altura.filter = 'blur(9px)';
  altura.strokeStyle = '#2a2a2a';
  altura.lineWidth = 9;
  for (let i = -filas; i <= columnas + filas; i++) {
    altura.beginPath();
    altura.moveTo(i * pasoX, 0);
    altura.lineTo(i * pasoX + filas * pasoX, alto);
    altura.stroke();
    altura.beginPath();
    altura.moveTo(i * pasoX, alto);
    altura.lineTo(i * pasoX + filas * pasoX, 0);
    altura.stroke();
  }
  // Botones: hundimientos más profundos en cada cruce de costuras.
  altura.fillStyle = '#000000';
  for (let c = 0; c <= columnas; c++) {
    for (let f = 0; f <= filas; f++) {
      altura.beginPath();
      altura.arc(c * pasoX, f * pasoY, 9, 0, Math.PI * 2);
      altura.fill();
    }
  }
  // Borde bajo: la superficie se asienta sobre la caja sin dejar un escalón.
  altura.filter = 'blur(14px)';
  altura.strokeStyle = '#000000';
  altura.lineWidth = 34;
  altura.strokeRect(0, 0, ancho, alto);
  altura.filter = 'none';

  // Color: blanco cálido, con las costuras un poco más grises que la tela.
  color.fillStyle = '#f5f5f2';
  color.fillRect(0, 0, ancho, alto);
  color.globalAlpha = 0.18;
  color.drawImage(canvasAltura, 0, 0);
  color.globalCompositeOperation = 'multiply';
  color.globalAlpha = 0.22;
  color.drawImage(canvasAltura, 0, 0);
  color.globalCompositeOperation = 'source-over';
  color.globalAlpha = 1;
  // Puntada visible de la costura.
  color.strokeStyle = 'rgba(150, 150, 145, 0.55)';
  color.lineWidth = 1.5;
  color.setLineDash([6, 5]);
  for (let i = -filas; i <= columnas + filas; i++) {
    color.beginPath();
    color.moveTo(i * pasoX, 0);
    color.lineTo(i * pasoX + filas * pasoX, alto);
    color.stroke();
    color.beginPath();
    color.moveTo(i * pasoX, alto);
    color.lineTo(i * pasoX + filas * pasoX, 0);
    color.stroke();
  }

  return {
    color: textura(canvasColor, { color: true, anisotropia: anisotropia }),
    altura: textura(canvasAltura, { anisotropia: anisotropia }),
  };
}

/** Espuma perforada: color con agujeros y relieve con los agujeros hundidos. */
export function texturasPerforadas(
  anisotropia: number,
  base: string,
  agujero: string,
  matiz?: string,
): { color: THREE.Texture; relieve: THREE.Texture } {
  const tamano = 256;
  const [canvasColor, color] = lienzo(tamano);
  const [canvasRelieve, relieve] = lienzo(tamano);

  color.fillStyle = base;
  color.fillRect(0, 0, tamano, tamano);
  // Matiz suave (el azul del gel) que da profundidad a la espuma blanca.
  if (matiz) {
    const azar = aleatorio(5);
    for (let i = 0; i < 40; i++) {
      const x = azar() * tamano;
      const y = azar() * tamano;
      const r = 12 + azar() * 30;
      const g = color.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, matiz);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      color.fillStyle = g;
      color.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  relieve.fillStyle = '#ffffff';
  relieve.fillRect(0, 0, tamano, tamano);

  // Cuadrícula de agujeros con filas alternas desplazadas.
  const paso = tamano / 4;
  for (let fila = 0; fila < 4; fila++) {
    for (let col = 0; col < 4; col++) {
      const x = col * paso + (fila % 2 ? paso / 2 : 0) + paso / 4;
      const y = fila * paso + paso / 2;
      color.fillStyle = agujero;
      color.beginPath();
      color.arc(x, y, 5, 0, Math.PI * 2);
      color.fill();
      const hueco = relieve.createRadialGradient(x, y, 0, x, y, 8);
      hueco.addColorStop(0, '#000000');
      hueco.addColorStop(0.7, '#202020');
      hueco.addColorStop(1, '#ffffff');
      relieve.fillStyle = hueco;
      relieve.beginPath();
      relieve.arc(x, y, 8, 0, Math.PI * 2);
      relieve.fill();
    }
  }

  return {
    color: textura(canvasColor, { color: true, repetir: [10, 8], anisotropia: anisotropia }),
    relieve: textura(canvasRelieve, { repetir: [10, 8], anisotropia: anisotropia }),
  };
}

/** Poros abiertos de la espuma de alta densidad: relieve en escala de grises. */
export function texturaPoros(anisotropia: number): THREE.Texture {
  const tamano = 256;
  const [canvas, ctx] = lienzo(tamano);
  const azar = aleatorio(29);
  ctx.fillStyle = '#d0d0d0';
  ctx.fillRect(0, 0, tamano, tamano);
  for (let i = 0; i < 1400; i++) {
    const x = azar() * tamano;
    const y = azar() * tamano;
    const r = 0.6 + azar() * azar() * 4;
    ctx.fillStyle = `rgba(20, 20, 20, ${0.35 + azar() * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return textura(canvas, { repetir: [6, 5], anisotropia: anisotropia });
}

/** Canales ondulados de la capa de transición: relieve en escala de grises. */
export function texturaCanales(anisotropia: number): THREE.Texture {
  const tamano = 256;
  const [canvas, ctx] = lienzo(tamano);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, tamano, tamano);
  ctx.filter = 'blur(2px)';
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 6;
  const filas = 4;
  for (let f = 0; f <= filas; f++) {
    const y0 = (f / filas) * tamano;
    ctx.beginPath();
    for (let x = 0; x <= tamano; x += 4) {
      // Dos ondas completas por baldosa para que la textura repita sin costura.
      const y = y0 + Math.sin((x / tamano) * Math.PI * 4) * 9;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }
  ctx.filter = 'none';
  return textura(canvas, { repetir: [3, 5], anisotropia: anisotropia });
}

/** Sombra de contacto bajo el colchón: gradiente que se oscurece hacia el centro. */
export function texturaSombraContacto(): THREE.Texture {
  const tamano = 256;
  const [canvas, ctx] = lienzo(tamano);
  const mitad = tamano / 2;
  const g = ctx.createRadialGradient(mitad, mitad, mitad * 0.35, mitad, mitad, mitad);
  g.addColorStop(0, 'rgba(20, 24, 32, 0.55)');
  g.addColorStop(0.6, 'rgba(20, 24, 32, 0.22)');
  g.addColorStop(1, 'rgba(20, 24, 32, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, tamano, tamano);
  return new THREE.CanvasTexture(canvas);
}

/** Etiqueta de la marca: azul marino con NUEVO RENACER en dorado. */
export function texturaEtiqueta(anisotropia: number): THREE.Texture {
  const ancho = 512;
  const alto = 160;
  const [canvas, ctx] = lienzo(ancho, alto);
  ctx.fillStyle = '#0e1b3d';
  ctx.fillRect(0, 0, ancho, alto);
  ctx.strokeStyle = '#d9a93b';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, ancho - 24, alto - 24);

  // Luna creciente del logo.
  ctx.fillStyle = '#f2d488';
  ctx.beginPath();
  ctx.arc(70, alto / 2, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e1b3d';
  ctx.beginPath();
  ctx.arc(82, alto / 2 - 8, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2d488';
  ctx.textBaseline = 'middle';
  ctx.font = '600 46px Gloock, Georgia, "Times New Roman", serif';
  ctx.fillText('NUEVO RENACER', 120, alto / 2 + 2, ancho - 145);

  return textura(canvas, { color: true, anisotropia: anisotropia });
}

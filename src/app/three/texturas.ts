import * as THREE from 'three';

function lienzo(tamano: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = tamano;
  canvas.height = tamano;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo crear el contexto 2D para las texturas.');
  }
  return [canvas, ctx];
}

/** Tela acolchada: costuras en rombo con un botón en cada cruce. */
export function texturaAcolchado(): THREE.CanvasTexture {
  const tamano = 512;
  const [canvas, ctx] = lienzo(tamano);
  ctx.fillStyle = '#f4efe2';
  ctx.fillRect(0, 0, tamano, tamano);

  const paso = tamano / 4;
  ctx.strokeStyle = 'rgba(150, 120, 60, 0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  for (let i = -tamano; i <= tamano * 2; i += paso) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + tamano, tamano);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, tamano);
    ctx.lineTo(i + tamano, 0);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Sombra suave en el centro de cada rombo para sugerir volumen.
  for (let x = 0; x <= tamano; x += paso) {
    for (let y = 0; y <= tamano; y += paso) {
      const gradiente = ctx.createRadialGradient(x, y, 0, x, y, 7);
      gradiente.addColorStop(0, 'rgba(120, 95, 45, 0.55)');
      gradiente.addColorStop(1, 'rgba(120, 95, 45, 0)');
      ctx.fillStyle = gradiente;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(3, 2);
  textura.anisotropy = 4;
  return textura;
}

/** Poros de espuma en escala de grises; se usa como relieve (bumpMap). */
export function texturaPoros(densidad: number): THREE.CanvasTexture {
  const tamano = 256;
  const [canvas, ctx] = lienzo(tamano);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, tamano, tamano);

  // Semilla fija para que la textura sea siempre igual.
  let semilla = 7;
  const aleatorio = () => {
    semilla = (semilla * 16807) % 2147483647;
    return semilla / 2147483647;
  };

  for (let i = 0; i < densidad; i++) {
    const x = aleatorio() * tamano;
    const y = aleatorio() * tamano;
    const radio = 0.6 + aleatorio() * 1.8;
    ctx.fillStyle = `rgba(60, 60, 60, ${0.25 + aleatorio() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, radio, 0, Math.PI * 2);
    ctx.fill();
  }

  const textura = new THREE.CanvasTexture(canvas);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(4, 3);
  return textura;
}

/** Sombra de contacto: gradiente radial que se oscurece hacia el centro. */
export function texturaSombra(): THREE.CanvasTexture {
  const tamano = 256;
  const [canvas, ctx] = lienzo(tamano);
  const mitad = tamano / 2;
  const gradiente = ctx.createRadialGradient(mitad, mitad, 0, mitad, mitad, mitad);
  gradiente.addColorStop(0, 'rgba(2, 6, 20, 0.85)');
  gradiente.addColorStop(0.55, 'rgba(2, 6, 20, 0.35)');
  gradiente.addColorStop(1, 'rgba(2, 6, 20, 0)');
  ctx.fillStyle = gradiente;
  ctx.fillRect(0, 0, tamano, tamano);
  return new THREE.CanvasTexture(canvas);
}

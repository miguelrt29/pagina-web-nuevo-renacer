import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { texturaSombraContacto } from './texturas-colchon';

/** Largo del colchón en la escena (190 cm). El ancho cambia con la medida elegida. */
export const LARGO = 1.9;
/** Ancho de referencia (140 cm, doble): la escala de ancho es relativa a él. */
export const ANCHO_REFERENCIA = 1.4;
const RADIO = 0.045;

/** Telas sacadas de las fotos del producto, en `public/imagenes/productos/`. */
export interface TelaProducto {
  /** Cara de arriba, enderezada desde la foto. */
  arriba: string;
  /** Costado largo, enderezado desde la foto. */
  lado: string;
  /** Color del ribete (cordón del borde). */
  ribete: number;
  /** Brillo de la tela: 0 mate, 1 satinada. */
  brillo: number;
}

export interface ColchonProducto {
  grupo: THREE.Group;
  /** Grupo que se escala a lo ancho según la medida elegida. */
  cuerpo: THREE.Group;
  /** Alto en metros. */
  alto: number;
  liberar(): void;
}

/** Contorno redondeado del colchón visto desde arriba, para los ribetes. */
function contorno(largo: number, ancho: number, esquina: number): THREE.Vector3[] {
  const a = largo / 2;
  const f = ancho / 2;
  const forma = new THREE.Shape();
  forma.moveTo(-a + esquina, -f);
  forma.lineTo(a - esquina, -f);
  forma.quadraticCurveTo(a, -f, a, -f + esquina);
  forma.lineTo(a, f - esquina);
  forma.quadraticCurveTo(a, f, a - esquina, f);
  forma.lineTo(-a + esquina, f);
  forma.quadraticCurveTo(-a, f, -a, f - esquina);
  forma.lineTo(-a, -f + esquina);
  forma.quadraticCurveTo(-a, -f, -a + esquina, -f);
  return forma.getSpacedPoints(200).map((p) => new THREE.Vector3(p.x, 0, p.y));
}

/**
 * Colchón de catálogo con las telas reales de la foto: un bloque redondeado con la tela de arriba,
 * la de los costados y dos ribetes. Las texturas se cargan aparte y se pasan ya listas.
 */
export function crearColchonProducto(
  texturas: { arriba: THREE.Texture; lado: THREE.Texture },
  tela: TelaProducto,
  altoCm: number,
): ColchonProducto {
  const recursos: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T): T => {
    recursos.push(x);
    return x;
  };

  const alto = altoCm / 100;
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);

  // Costados cortos: la misma tela, repetida en proporción para que el estampado no se estire.
  const ladoCorto = guardar(texturas.lado.clone());
  ladoCorto.repeat.set(ANCHO_REFERENCIA / LARGO, 1);
  ladoCorto.needsUpdate = true;

  const rugosidad = THREE.MathUtils.lerp(0.98, 0.82, tela.brillo);
  const material = (mapa: THREE.Texture) =>
    guardar(new THREE.MeshStandardMaterial({ map: mapa, roughness: rugosidad }));
  const mLado = material(texturas.lado);
  const mCorto = material(ladoCorto);
  const mArriba = material(texturas.arriba);
  // Orden de caras de BoxGeometry: +x, -x, +y, -y, +z, -z.
  const geometria = guardar(new RoundedBoxGeometry(LARGO, alto, ANCHO_REFERENCIA, 5, RADIO));
  const bloque = new THREE.Mesh(geometria, [mCorto, mCorto, mArriba, mLado, mLado, mLado]);
  bloque.position.y = alto / 2;
  bloque.castShadow = true;
  bloque.receiveShadow = true;
  cuerpo.add(bloque);

  // Ribetes arriba y abajo, como el cordón de las fotos.
  const mRibete = guardar(
    new THREE.MeshStandardMaterial({
      color: tela.ribete,
      roughness: 0.45 + 0.3 * (1 - tela.brillo),
    }),
  );
  const curva = new THREE.CatmullRomCurve3(
    contorno(LARGO + 0.004, ANCHO_REFERENCIA + 0.004, RADIO * 1.6),
    true,
    'catmullrom',
    0,
  );
  const tubo = guardar(new THREE.TubeGeometry(curva, 400, 0.012, 8, true));
  for (const y of [alto - 0.016, 0.016]) {
    const ribete = new THREE.Mesh(tubo, mRibete);
    ribete.position.y = y;
    ribete.castShadow = true;
    cuerpo.add(ribete);
  }

  // Sombra de contacto suave bajo el colchón.
  const mSombra = guardar(
    new THREE.MeshBasicMaterial({
      map: guardar(texturaSombraContacto()),
      transparent: true,
      depthWrite: false,
    }),
  );
  const sombra = new THREE.Mesh(
    guardar(new THREE.PlaneGeometry(LARGO * 1.35, ANCHO_REFERENCIA * 1.45)),
    mSombra,
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.002;
  cuerpo.add(sombra);

  return {
    grupo,
    cuerpo,
    alto,
    liberar: () => recursos.forEach((x) => x.dispose()),
  };
}

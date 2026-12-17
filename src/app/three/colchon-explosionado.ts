import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  texturaCanales,
  texturaEtiqueta,
  texturaPoros,
  texturaSombraContacto,
  texturasAcolchado,
  texturasPerforadas,
  texturasTejido,
} from './texturas-colchon';

/** Medidas en metros, aproximadas a un colchón doble visto en 3/4. */
export const ANCHO = 2.0;
export const FONDO = 1.6;
/** Separación entre capas con el colchón totalmente abierto. */
export const HUECO = 0.3;

const RADIO = 0.03;
const ALTO_CUERPO_BASE = 0.3;
const ALTO_RESORTES = 0.12;
const MARCO = 0.09;

/** Grosor de las capas que se separan, de arriba hacia abajo. */
const GROSORES = { cubierta: 0.16, viscoelastica: 0.08, transicion: 0.08, nucleo: 0.14 };

export const DORADO = 0xd9a93b;

/** Una capa que sube al abrir el colchón. `orden` 0 es la cubierta. */
export interface CapaMovil {
  objeto: THREE.Object3D;
  orden: number;
  yCerrado: number;
  /** Cuántos huecos la separan de la base: la cubierta sube 4, el núcleo 1. */
  huecosDebajo: number;
}

export interface ColchonExplosionado {
  grupo: THREE.Group;
  capas: CapaMovil[];
  /** Alto total cerrado y abierto, para encuadrar la cámara. */
  altoCerrado: number;
  altoAbierto: number;
  liberar(): void;
}

/** Guarda todo lo que se crea para liberarlo junto al final. */
class Recursos {
  private readonly lista = new Set<{ dispose(): void }>();

  agregar<T extends { dispose(): void }>(recurso: T): T {
    this.lista.add(recurso);
    return recurso;
  }

  liberar(): void {
    for (const recurso of this.lista) {
      recurso.dispose();
    }
    this.lista.clear();
  }
}

function sombras<T extends THREE.Object3D>(objeto: T): T {
  objeto.traverse((hijo) => {
    hijo.castShadow = true;
    hijo.receiveShadow = true;
  });
  return objeto;
}

/** Ribete: un tubo delgado que recorre el borde redondeado de la capa a la altura `y`. */
function ribete(r: Recursos, material: THREE.Material, y: number, grosor = 0.011): THREE.Mesh {
  const forma = new THREE.Shape();
  const a = ANCHO / 2 + 0.002;
  const f = FONDO / 2 + 0.002;
  const esquina = RADIO * 1.4;
  forma.moveTo(-a + esquina, -f);
  forma.lineTo(a - esquina, -f);
  forma.quadraticCurveTo(a, -f, a, -f + esquina);
  forma.lineTo(a, f - esquina);
  forma.quadraticCurveTo(a, f, a - esquina, f);
  forma.lineTo(-a + esquina, f);
  forma.quadraticCurveTo(-a, f, -a, f - esquina);
  forma.lineTo(-a, -f + esquina);
  forma.quadraticCurveTo(-a, -f, -a + esquina, -f);
  const puntos = forma.getSpacedPoints(240).map((p) => new THREE.Vector3(p.x, y, p.y));
  const curva = new THREE.CatmullRomCurve3(puntos, true, 'catmullrom', 0);
  const geometria = r.agregar(new THREE.TubeGeometry(curva, 480, grosor, 8, true));
  return new THREE.Mesh(geometria, material);
}

function etiqueta(r: Recursos, textura: THREE.Texture, ancho: number): THREE.Mesh {
  const geometria = r.agregar(new THREE.PlaneGeometry(ancho, ancho * (160 / 512)));
  const material = r.agregar(new THREE.MeshStandardMaterial({ map: textura, roughness: 0.55 }));
  return new THREE.Mesh(geometria, material);
}

export function crearColchonExplosionado(anisotropia: number): ColchonExplosionado {
  const r = new Recursos();
  const grupo = new THREE.Group();

  const tejido = texturasTejido(anisotropia);
  const acolchado = texturasAcolchado(anisotropia);
  const visco = texturasPerforadas(anisotropia, '#eef5fb', '#5e93c4', 'rgba(120, 180, 230, 0.35)');
  const coral = texturasPerforadas(anisotropia, '#e88a73', '#b5573f');
  const poros = texturaPoros(anisotropia);
  const canales = texturaCanales(anisotropia);
  const textoMarca = texturaEtiqueta(anisotropia);
  for (const t of [
    tejido.color,
    tejido.relieve,
    acolchado.color,
    acolchado.altura,
    visco.color,
    visco.relieve,
    coral.color,
    coral.relieve,
    poros,
    canales,
    textoMarca,
  ]) {
    r.agregar(t);
  }

  const tela = r.agregar(
    new THREE.MeshStandardMaterial({
      map: tejido.color,
      bumpMap: tejido.relieve,
      bumpScale: 0.6,
      roughness: 0.95,
    }),
  );
  const oro = r.agregar(
    new THREE.MeshStandardMaterial({ color: DORADO, metalness: 0.55, roughness: 0.38 }),
  );
  const asa = r.agregar(new THREE.MeshStandardMaterial({ color: 0x3f4247, roughness: 0.9 }));

  // ---------- Base de resortes ensacados (fija) ----------
  const base = new THREE.Group();
  const cuerpo = new THREE.Mesh(
    r.agregar(new RoundedBoxGeometry(ANCHO, ALTO_CUERPO_BASE, FONDO, 4, RADIO)),
    tela,
  );
  cuerpo.position.y = ALTO_CUERPO_BASE / 2;
  base.add(cuerpo);
  base.add(ribete(r, oro, 0.012), ribete(r, oro, ALTO_CUERPO_BASE - 0.006));

  // Asas verticales cosidas en el frente y en el costado derecho.
  const geometriaAsa = r.agregar(
    new RoundedBoxGeometry(0.06, ALTO_CUERPO_BASE * 0.78, 0.016, 2, 0.006),
  );
  for (const x of [-0.5, 0.5]) {
    const a = new THREE.Mesh(geometriaAsa, asa);
    a.position.set(x, ALTO_CUERPO_BASE / 2, FONDO / 2 + 0.006);
    base.add(a);
  }
  for (const z of [-0.4, 0.4]) {
    const a = new THREE.Mesh(geometriaAsa, asa);
    a.rotation.y = Math.PI / 2;
    a.position.set(ANCHO / 2 + 0.006, ALTO_CUERPO_BASE / 2, z);
    base.add(a);
  }
  const etiquetaBase = etiqueta(r, textoMarca, 0.36);
  etiquetaBase.position.set(-0.68, ALTO_CUERPO_BASE * 0.52, FONDO / 2 + 0.004);
  base.add(etiquetaBase);

  // Marco de espuma gris clara alrededor de los resortes.
  const espumaMarco = r.agregar(
    new THREE.MeshStandardMaterial({ color: 0xd3d6da, roughness: 0.92 }),
  );
  const yMarco = ALTO_CUERPO_BASE + ALTO_RESORTES / 2;
  const largoX = r.agregar(new RoundedBoxGeometry(ANCHO, ALTO_RESORTES, MARCO, 2, 0.015));
  const largoZ = r.agregar(
    new RoundedBoxGeometry(MARCO, ALTO_RESORTES, FONDO - MARCO * 2, 2, 0.015),
  );
  for (const z of [-1, 1]) {
    const barra = new THREE.Mesh(largoX, espumaMarco);
    barra.position.set(0, yMarco, z * (FONDO / 2 - MARCO / 2));
    base.add(barra);
  }
  for (const x of [-1, 1]) {
    const barra = new THREE.Mesh(largoZ, espumaMarco);
    barra.position.set(x * (ANCHO / 2 - MARCO / 2), yMarco, 0);
    base.add(barra);
  }

  // Resortes ensacados: bolsitas de tela blanca, un poco abombadas, en cuadrícula.
  const radioBolsa = 0.04;
  const perfil = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radioBolsa * 0.82, 0),
    new THREE.Vector2(radioBolsa, ALTO_RESORTES * 0.18),
    new THREE.Vector2(radioBolsa * 1.03, ALTO_RESORTES * 0.5),
    new THREE.Vector2(radioBolsa, ALTO_RESORTES * 0.82),
    new THREE.Vector2(radioBolsa * 0.82, ALTO_RESORTES * 0.98),
    new THREE.Vector2(0, ALTO_RESORTES * 0.98),
  ];
  const geometriaBolsa = r.agregar(new THREE.LatheGeometry(perfil, 14));
  const telaBolsa = r.agregar(new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.88 }));
  const internoX = ANCHO - MARCO * 2 - 0.02;
  const internoZ = FONDO - MARCO * 2 - 0.02;
  const paso = radioBolsa * 2.08;
  const columnas = Math.floor(internoX / paso);
  const filas = Math.floor(internoZ / paso);
  const bolsas = r.agregar(new THREE.InstancedMesh(geometriaBolsa, telaBolsa, columnas * filas));
  const matriz = new THREE.Matrix4();
  let i = 0;
  for (let c = 0; c < columnas; c++) {
    for (let f = 0; f < filas; f++) {
      matriz.makeTranslation(
        -((columnas - 1) * paso) / 2 + c * paso,
        ALTO_CUERPO_BASE,
        -((filas - 1) * paso) / 2 + f * paso,
      );
      bolsas.setMatrixAt(i++, matriz);
    }
  }
  bolsas.instanceMatrix.needsUpdate = true;
  base.add(bolsas);
  grupo.add(sombras(base));

  // Sombra de contacto: asienta el colchón en el piso aunque la luz principal venga de lado.
  const contacto = new THREE.Mesh(
    r.agregar(new THREE.PlaneGeometry(ANCHO * 1.45, FONDO * 1.5)),
    r.agregar(
      new THREE.MeshBasicMaterial({
        map: r.agregar(texturaSombraContacto()),
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  contacto.rotation.x = -Math.PI / 2;
  contacto.position.y = 0.002;
  grupo.add(contacto);

  // ---------- Capas que se separan (de abajo hacia arriba al apilarlas) ----------
  const capas: CapaMovil[] = [];
  let techo = ALTO_CUERPO_BASE + ALTO_RESORTES;

  const apilar = (objeto: THREE.Object3D, grosor: number, orden: number, huecosDebajo: number) => {
    const yCerrado = techo;
    objeto.position.y = yCerrado;
    techo += grosor;
    grupo.add(sombras(objeto));
    capas.push({ objeto, orden, yCerrado, huecosDebajo });
  };

  /** Placa de espuma con su origen en la cara de abajo. */
  const placa = (grosor: number, material: THREE.Material | THREE.Material[]): THREE.Object3D => {
    const geometria = r.agregar(
      new RoundedBoxGeometry(ANCHO, grosor, FONDO, 4, Math.min(RADIO, grosor * 0.4)),
    );
    geometria.translate(0, grosor / 2, 0);
    return new THREE.Mesh(geometria, material);
  };

  // Núcleo de alta densidad: carbón mate con poros.
  apilar(
    placa(
      GROSORES.nucleo,
      r.agregar(
        new THREE.MeshStandardMaterial({
          color: 0x2c2e33,
          bumpMap: poros,
          bumpScale: 2.2,
          roughness: 0.97,
        }),
      ),
    ),
    GROSORES.nucleo,
    3,
    1,
  );

  // Transición ergonómica: coral pastel con canales ondulados en la cara de arriba
  // (la cara de arriba es el material 2 de la caja; los costados llevan solo las perforaciones).
  const coralCostado = r.agregar(
    new THREE.MeshStandardMaterial({
      map: coral.color,
      bumpMap: coral.relieve,
      bumpScale: 1.2,
      roughness: 0.93,
    }),
  );
  const coralArriba = r.agregar(
    new THREE.MeshStandardMaterial({
      color: 0xe88a73,
      bumpMap: canales,
      bumpScale: 3,
      roughness: 0.93,
    }),
  );
  apilar(
    placa(GROSORES.transicion, [
      coralCostado,
      coralCostado,
      coralArriba,
      coralCostado,
      coralCostado,
      coralCostado,
    ]),
    GROSORES.transicion,
    2,
    2,
  );

  // Viscoelástica con gel: azul cielo claro con perforaciones.
  apilar(
    placa(
      GROSORES.viscoelastica,
      r.agregar(
        new THREE.MeshStandardMaterial({
          map: visco.color,
          bumpMap: visco.relieve,
          bumpScale: 1.4,
          roughness: 0.85,
        }),
      ),
    ),
    GROSORES.viscoelastica,
    1,
    3,
  );

  // Cubierta acolchada: banda de tela gris con ribetes dorados y superficie blanca en rombos.
  const cubierta = new THREE.Group();
  const banda = placa(GROSORES.cubierta - 0.01, tela);
  cubierta.add(banda);
  cubierta.add(ribete(r, oro, 0.008), ribete(r, oro, GROSORES.cubierta - 0.016));
  const superficie = new THREE.Mesh(
    r.agregar(new THREE.PlaneGeometry(ANCHO - 0.05, FONDO - 0.05, 320, 256)),
    r.agregar(
      new THREE.MeshStandardMaterial({
        map: acolchado.color,
        displacementMap: acolchado.altura,
        displacementScale: 0.03,
        bumpMap: acolchado.altura,
        bumpScale: 1.2,
        roughness: 0.82,
      }),
    ),
  );
  superficie.rotation.x = -Math.PI / 2;
  superficie.position.y = GROSORES.cubierta - 0.012;
  cubierta.add(superficie);
  const etiquetaCubierta = etiqueta(r, textoMarca, 0.3);
  etiquetaCubierta.position.set(0.45, GROSORES.cubierta * 0.45, FONDO / 2 + 0.004);
  cubierta.add(etiquetaCubierta);
  apilar(cubierta, GROSORES.cubierta, 0, 4);

  const altoCerrado = techo;
  return {
    grupo,
    capas,
    altoCerrado,
    altoAbierto: altoCerrado + HUECO * 4,
    liberar: () => r.liberar(),
  };
}

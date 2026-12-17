import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Capa, TipoCapa } from '../models/colchon.model';
import { aplicarShaderCapa, crearUniformesCapa, OpcionesShaderCapa, UniformesCapa } from './shaders-capas';

export const ANCHO_COLCHON = 2;
export const FONDO_COLCHON = 1.45;

/** Texturas compartidas por todas las capas; viven lo mismo que la escena. */
export interface TexturasCapas {
  acolchado: THREE.Texture;
  porosFinos: THREE.Texture;
  porosGruesos: THREE.Texture;
}

/** Una capa ya construida: su objeto 3D y lo necesario para animarla y liberarla. */
export interface Capa3D {
  objeto: THREE.Object3D;
  materiales: THREE.MeshStandardMaterial[];
  /** Tiempo y apertura que la escena pasa a los shaders en cada cuadro. */
  uniformes: UniformesCapa;
  liberar(): void;
}

function cajaRedondeada(grosor: number): THREE.BufferGeometry {
  const radio = Math.min(0.06, grosor * 0.45);
  return new RoundedBoxGeometry(ANCHO_COLCHON, grosor, FONDO_COLCHON, 4, radio);
}

function capaSolida(
  material: THREE.MeshStandardMaterial,
  uniformes: UniformesCapa,
  opciones: OpcionesShaderCapa,
): Capa3D {
  aplicarShaderCapa(material, uniformes, opciones);
  const geometria = cajaRedondeada(opciones.grosor);
  const malla = new THREE.Mesh(geometria, material);
  return {
    objeto: malla,
    materiales: [material],
    uniformes,
    liberar: () => {
      geometria.dispose();
      material.dispose();
    },
  };
}

/** Curva helicoidal centrada en el origen, usada para dibujar cada resorte. */
class Helice extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly radio: number,
    private readonly alto: number,
    private readonly vueltas: number,
  ) {
    super();
  }

  override getPoint(t: number, destino = new THREE.Vector3()): THREE.Vector3 {
    const angulo = t * Math.PI * 2 * this.vueltas;
    return destino.set(Math.cos(angulo) * this.radio, t * this.alto - this.alto / 2, Math.sin(angulo) * this.radio);
  }
}

function capaResortes(grosor: number, uniformes: UniformesCapa): Capa3D {
  const separacion = 0.19;
  const columnas = Math.floor(ANCHO_COLCHON / separacion);
  const filas = Math.floor(FONDO_COLCHON / separacion);
  const radio = separacion * 0.4;

  const geometria = new THREE.TubeGeometry(new Helice(radio, grosor * 0.92, 5), 110, 0.007, 5, false);
  const material = new THREE.MeshStandardMaterial({ color: 0xc3ccd8, metalness: 0.85, roughness: 0.32 });
  // Cerrados se ven a su altura normal; al abrir el colchón se estiran un 16 %.
  aplicarShaderCapa(material, uniformes, {
    grosor: grosor * 0.92,
    brilloBorde: 0.5,
    sombraInferior: 0.3,
    estiramiento: 0.16,
  });
  const resortes = new THREE.InstancedMesh(geometria, material, columnas * filas);

  const matriz = new THREE.Matrix4();
  const inicioX = -((columnas - 1) * separacion) / 2;
  const inicioZ = -((filas - 1) * separacion) / 2;
  let i = 0;
  for (let c = 0; c < columnas; c++) {
    for (let f = 0; f < filas; f++) {
      matriz.makeTranslation(inicioX + c * separacion, 0, inicioZ + f * separacion);
      resortes.setMatrixAt(i++, matriz);
    }
  }
  resortes.instanceMatrix.needsUpdate = true;

  // Marco delgado alrededor de los resortes para que se lean como una sola capa.
  const marcoGeometria = new THREE.EdgesGeometry(new THREE.BoxGeometry(ANCHO_COLCHON - 0.04, grosor, FONDO_COLCHON - 0.04));
  const marcoMaterial = new THREE.LineBasicMaterial({ color: 0x8f9bb0, transparent: true, opacity: 0.6 });
  const marco = new THREE.LineSegments(marcoGeometria, marcoMaterial);

  const grupo = new THREE.Group();
  grupo.add(resortes, marco);

  return {
    objeto: grupo,
    materiales: [material],
    uniformes,
    liberar: () => {
      geometria.dispose();
      material.dispose();
      marcoGeometria.dispose();
      marcoMaterial.dispose();
    },
  };
}

type Fabrica = (capa: Capa, texturas: TexturasCapas, uniformes: UniformesCapa) => Capa3D;

const fabricas: Record<TipoCapa, Fabrica> = {
  tela: (capa, t, u) =>
    capaSolida(
      new THREE.MeshStandardMaterial({ map: t.acolchado, bumpMap: t.acolchado, bumpScale: 2, roughness: 0.92 }),
      u,
      { grosor: capa.grosor, brilloBorde: 0.6, sombraInferior: 0.4 },
    ),
  viscoelastica: (capa, t, u) =>
    capaSolida(
      new THREE.MeshStandardMaterial({ color: 0xcfe0f2, bumpMap: t.porosFinos, bumpScale: 1.2, roughness: 0.96 }),
      u,
      { grosor: capa.grosor, brilloBorde: 0.6, sombraInferior: 0.45, respiracion: 0.1 },
    ),
  'alta-densidad': (capa, t, u) =>
    capaSolida(
      new THREE.MeshStandardMaterial({ color: 0x41609c, bumpMap: t.porosGruesos, bumpScale: 1.5, roughness: 0.9 }),
      u,
      { grosor: capa.grosor, brilloBorde: 0.5, sombraInferior: 0.5 },
    ),
  resortes: (capa, _t, u) => capaResortes(capa.grosor, u),
};

/** `movimiento` es false con "reducir movimiento": la espuma no respira y los resortes no vibran. */
export function crearCapa3D(capa: Capa, texturas: TexturasCapas, movimiento = true): Capa3D {
  return fabricas[capa.tipo](capa, texturas, crearUniformesCapa(movimiento));
}

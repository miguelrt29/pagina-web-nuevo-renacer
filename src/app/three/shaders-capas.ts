import * as THREE from 'three';
import { ANCHO_COLCHON, FONDO_COLCHON } from './capas-3d';

/**
 * Shaders que se añaden encima de los MeshStandardMaterial de cada capa con `onBeforeCompile`.
 * Así se conservan las texturas, las luces, el entorno y el fundido de opacidad de entrada.
 *
 * - Borde dorado (fresnel): los bordes que miran de lado brillan como el contraluz de la luna.
 * - Sombra inferior: la parte baja de cada capa se oscurece, como si la capa de abajo recibiera su sombra.
 * - Respiración (espuma viscoelástica): aparece una huella que se hunde rápido y se recupera despacio.
 * - Estiramiento (resortes): comprimidos con el colchón cerrado, estirados al abrirlo.
 */

/** Valores que la escena actualiza en cada cuadro; se comparten por referencia con el shader. */
export interface UniformesCapa {
  uTiempo: THREE.IUniform<number>;
  uApertura: THREE.IUniform<number>;
  /** 1 con movimiento normal, 0 con "reducir movimiento": apaga la respiración y el vaivén. */
  uMovimiento: THREE.IUniform<number>;
}

export interface OpcionesShaderCapa {
  /** Grosor de la capa; la sombra inferior se calcula sobre él. */
  grosor: number;
  /** Intensidad del borde dorado (0 lo apaga). */
  brilloBorde?: number;
  /** Cuánto se oscurece la base de la capa (0 = nada, 1 = negro). */
  sombraInferior?: number;
  /** Profundidad del hundimiento de la espuma; solo la viscoelástica. */
  respiracion?: number;
  /** Cuánto se estiran los resortes con el colchón abierto (0,15 = 15 %). */
  estiramiento?: number;
}

/** Dorado del logo, igual al del contraluz de la escena. */
const DORADO = new THREE.Color(0xf2c46a);

export function crearUniformesCapa(movimiento: boolean): UniformesCapa {
  return {
    uTiempo: { value: 0 },
    uApertura: { value: 0 },
    uMovimiento: { value: movimiento ? 1 : 0 },
  };
}

/** Hundimiento de la espuma: rápido al apoyarse, lento al recuperarse (como al quitar la mano). */
// Es función (no constante) porque capas-3d.ts importa este archivo: las medidas se leen al compilar.
const glslHundimiento = (): string => /* glsl */ `
  uniform float uTiempo;
  uniform float uMovimiento;
  uniform float uRespiracion;

  // Devuelve cuánto baja la superficie (negativo) en el punto xz de la cara superior.
  float hundimiento(vec2 xz) {
    vec2 q = xz / vec2(${(ANCHO_COLCHON / 2).toFixed(3)}, ${(FONDO_COLCHON / 2).toFixed(3)});
    q.x += 0.18; // la huella queda un poco hacia la cabecera
    float r = length(q * vec2(1.0, 1.15));
    float huella = 1.0 - smoothstep(0.0, 0.62, r);
    huella *= huella;
    float t = fract(uTiempo / 7.0);
    float apoyo = smoothstep(0.0, 0.12, t);
    float recuperacion = exp(-max(t - 0.12, 0.0) * 4.5);
    return -uRespiracion * huella * apoyo * recuperacion * uMovimiento;
  }
`;

export function aplicarShaderCapa(
  material: THREE.MeshStandardMaterial,
  uniformes: UniformesCapa,
  opciones: OpcionesShaderCapa,
): void {
  const brillo = opciones.brilloBorde ?? 0.35;
  const sombra = opciones.sombraInferior ?? 0.35;
  const respiracion = opciones.respiracion ?? 0;
  const estiramiento = opciones.estiramiento ?? 0;

  material.onBeforeCompile = (shader) => {
    // Mismo objeto que guarda la escena: actualizar `.value` llega al shader sin guardar `shader`.
    Object.assign(shader.uniforms, uniformes, {
      uMitadGrosor: { value: opciones.grosor / 2 },
      uColorBorde: { value: DORADO },
      uBrilloBorde: { value: brillo },
      uSombraInferior: { value: sombra },
      uRespiracion: { value: respiracion },
      uEstiramiento: { value: estiramiento },
    });

    let vertice = shader.vertexShader;
    vertice = vertice.replace(
      '#include <common>',
      /* glsl */ `#include <common>
      uniform float uMitadGrosor;
      uniform float uApertura;
      uniform float uEstiramiento;
      varying float vAltura;
      varying float vNormalY;
      varying vec3 vPosLocal;
      varying vec3 vEjeX;
      varying vec3 vEjeZ;
      uniform float uTiempo;
      uniform float uMovimiento;`,
    );

    vertice = vertice.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
      vAltura = position.y / uMitadGrosor;
      // 1 arriba, 0 en los costados, -1 abajo; los bordes redondeados quedan en medio.
      vNormalY = objectNormal.y;
      vPosLocal = position;
      // Ejes x y z del colchón en espacio de vista, para inclinar la normal en el fragmento.
      vEjeX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
      vEjeZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
      ${
        estiramiento > 0
          ? /* glsl */ `
      // Cada resorte respira con un pequeño desfase para que no se muevan todos a la vez.
      float desfase = float(gl_InstanceID) * 0.73;
      float vaiven = sin(uTiempo * 1.6 + desfase) * 0.02 * uApertura * uMovimiento;
      transformed.y *= 1.0 + uEstiramiento * uApertura + vaiven;`
          : ''
      }`,
    );
    shader.vertexShader = vertice;

    let fragmento = shader.fragmentShader;
    fragmento = fragmento.replace(
      '#include <common>',
      /* glsl */ `#include <common>
      uniform vec3 uColorBorde;
      uniform float uBrilloBorde;
      uniform float uSombraInferior;
      varying float vAltura;
      varying float vNormalY;
      varying vec3 vPosLocal;
      varying vec3 vEjeX;
      varying vec3 vEjeZ;
      ${respiracion > 0 ? glslHundimiento() : ''}`,
    );
    // Tras emissivemap_fragment ya existen la normal final (con relieve) y vViewPosition (vista).
    if (respiracion > 0) {
      // La cara de arriba es un solo plano sin vértices interiores, así que la huella se dibuja
      // con luz: se inclina la normal según la pendiente del hundimiento y se oscurece el fondo.
      fragmento = fragmento.replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        float caraSuperior = smoothstep(0.6, 0.95, vNormalY);
        float profundidadHuella = 0.0;
        if (caraSuperior > 0.0) {
          float e = 0.01;
          float h0 = hundimiento(vPosLocal.xz);
          float dhx = (hundimiento(vPosLocal.xz + vec2(e, 0.0)) - h0) / e;
          float dhz = (hundimiento(vPosLocal.xz + vec2(0.0, e)) - h0) / e;
          normal = normalize(normal - (dhx * vEjeX + dhz * vEjeZ) * caraSuperior);
          profundidadHuella = -h0 * caraSuperior;
        }`,
      );
    }
    fragmento = fragmento.replace(
      '#include <emissivemap_fragment>',
      /* glsl */ `#include <emissivemap_fragment>
      // Fresnel solo en los costados: en la cara de arriba, vista casi rasante, lavaría el color.
      float lado = 1.0 - smoothstep(0.1, 0.8, abs(vNormalY));
      float fresnel = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.5) * lado;
      // Ribete: un filo dorado en el borde redondeado de arriba, como la costura de un colchón real.
      float ribete = smoothstep(0.12, 0.4, vNormalY) * (1.0 - smoothstep(0.6, 0.92, vNormalY));
      totalEmissiveRadiance += uColorBorde * max(fresnel, ribete) * uBrilloBorde;`,
    );
    fragmento = fragmento.replace(
      '#include <opaque_fragment>',
      /* glsl */ `float sombraBase = smoothstep(-1.0, 0.5, vAltura);
      outgoingLight *= mix(1.0 - uSombraInferior, 1.0, sombraBase);
      ${respiracion > 0 ? 'outgoingLight *= 1.0 - profundidadHuella * 2.0;' : ''}
      #include <opaque_fragment>`,
    );
    shader.fragmentShader = fragmento;
  };

  // Los shaders cambian según las opciones: sin esta clave el renderer reutilizaría un solo programa.
  material.customProgramCacheKey = () =>
    `capa-${respiracion > 0 ? 'respira' : 'quieta'}-${estiramiento > 0 ? 'estira' : 'fija'}`;
}

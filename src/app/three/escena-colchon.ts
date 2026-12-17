import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Capa } from '../models/colchon.model';
import { ANCHO_COLCHON, Capa3D, crearCapa3D, FONDO_COLCHON, TexturasCapas } from './capas-3d';
import { Resorte } from './resorte';
import { TRAMO_FIN, TRAMO_INICIO } from './tramos-historia';
import { texturaAcolchado, texturaPoros, texturaSombra } from './texturas';

/** Posición en píxeles (relativa al canvas) donde va la etiqueta de cada capa. */
export interface PosicionEtiqueta {
  x: number;
  y: number;
  opacidad: number;
}

interface CapaViva {
  c3d: Capa3D;
  grosor: number;
  yCerrado: number;
  yAbierto: number;
  apertura: Resorte;
  entrada: Resorte;
  objetivoPendiente: number;
  cambioEn: number;
  entradaEn: number;
  opaca: boolean;
}

/** Separación vertical entre capas cuando el colchón está abierto. */
const HUECO = 0.3;
/** Retraso entre capas al abrir o cerrar (escalonado). */
const ESCALONADO_MS = 45;
/** Retraso de la primera capa que aparece; cada siguiente espera un 75 % del anterior. */
const ESCALONADO_ENTRADA_MS = 80;
/** Rigidez de los resortes: cerrar es más rápido que abrir. */
const RIGIDEZ_ABRIR = 180;
const RIGIDEZ_CERRAR = 280;

/** Retraso acumulado decreciente (80, 140, 185… ms): un escalonado no uniforme se ve más natural. */
function retrasoEntrada(orden: number): number {
  let total = 0;
  for (let j = 0; j < orden; j++) {
    total += ESCALONADO_ENTRADA_MS * 0.75 ** j;
  }
  return total;
}
/** Altura desde la que cae cada capa al aparecer. */
const CAIDA_ENTRADA = 0.45;
/** Giro base del colchón (vista 3/4) y giro extra al abrirlo. */
const GIRO_BASE = -0.18;
const GIRO_ABIERTO = 0.2;
/** Historia por scroll: el colchón empieza más de frente (ver tramos-historia.ts). */
const GIRO_INICIAL_SCROLL = -0.6;

export class EscenaColchon {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly escena = new THREE.Scene();
  private readonly camara = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  private readonly grupo = new THREE.Group();
  private readonly texturas: TexturasCapas;
  private readonly sombra: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly entorno: THREE.Texture;
  private readonly giro = new Resorte(0, 120, 1);
  private readonly punto = new THREE.Vector3();
  private readonly reducirMovimiento: boolean;

  private capas: CapaViva[] = [];
  private abierto = false;
  private modoScroll = false;
  private ultimoProgreso = 0;
  private ancho = 1;
  private alto = 1;
  private enPantalla = true;
  private idCuadro = 0;
  private ultimoCuadro = 0;
  private tiempo = 0;
  private alMoverEtiquetas?: (posiciones: PosicionEtiqueta[]) => void;

  private readonly observadorTamano: ResizeObserver;
  private readonly observadorPantalla: IntersectionObserver;
  private readonly alCambiarVisibilidad = () => this.actualizarBucle();

  /** Lanza un error si el navegador no soporta WebGL. */
  constructor(canvas: HTMLCanvasElement, contenedor: HTMLElement) {
    this.reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.escena.environment = this.entorno;
    this.escena.environmentIntensity = 0.5;

    // Luz de luna fría desde arriba a la izquierda y un contraluz dorado.
    this.escena.add(new THREE.HemisphereLight(0xc4d4ff, 0x0b1430, 0.9));
    const luna = new THREE.DirectionalLight(0xe2eaff, 1.7);
    luna.position.set(-3, 5, 3);
    const contraluz = new THREE.DirectionalLight(0xf2c46a, 1.3);
    contraluz.position.set(3, 2, -3);
    this.escena.add(luna, contraluz);

    this.texturas = {
      acolchado: texturaAcolchado(),
      porosFinos: texturaPoros(2200),
      porosGruesos: texturaPoros(900),
    };

    this.sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(ANCHO_COLCHON * 1.5, FONDO_COLCHON * 1.7),
      new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false }),
    );
    this.sombra.rotation.x = -Math.PI / 2;
    this.grupo.add(this.sombra);
    this.escena.add(this.grupo);

    this.observadorTamano = new ResizeObserver(([entrada]) => {
      this.ajustarTamano(entrada.contentRect.width, entrada.contentRect.height);
    });
    this.observadorTamano.observe(contenedor);

    this.observadorPantalla = new IntersectionObserver(([entrada]) => {
      this.enPantalla = entrada.isIntersecting;
      this.actualizarBucle();
    });
    this.observadorPantalla.observe(contenedor);
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);

    const caja = contenedor.getBoundingClientRect();
    this.ajustarTamano(caja.width, caja.height);
    this.actualizarBucle();
  }

  onEtiquetas(callback: (posiciones: PosicionEtiqueta[]) => void): void {
    this.alMoverEtiquetas = callback;
  }

  /** Reemplaza el colchón. Las capas vienen de arriba hacia abajo. */
  setCapas(capas: Capa[]): void {
    this.liberarCapas();

    const total = capas.reduce((suma, capa) => suma + capa.grosor, 0);
    const n = capas.length;
    const ahora = performance.now();
    let techo = total / 2;

    this.capas = capas.map((capa, i) => {
      const c3d = crearCapa3D(capa, this.texturas, !this.reducirMovimiento);
      const yCerrado = techo - capa.grosor / 2;
      techo -= capa.grosor;
      const yAbierto = yCerrado + ((n - 1) / 2 - i) * HUECO;
      const inicial = this.abierto ? 1 : 0;

      // Con movimiento reducido la capa no cae, pero sí aparece con un fundido suave.
      const entrada = new Resorte(0, 140, 1);
      const opaca = false;
      for (const material of c3d.materiales) {
        material.transparent = true;
        material.opacity = 0;
      }
      this.grupo.add(c3d.objeto);

      return {
        c3d,
        grosor: capa.grosor,
        yCerrado,
        yAbierto,
        apertura: new Resorte(inicial, this.abierto ? RIGIDEZ_ABRIR : RIGIDEZ_CERRAR),
        entrada,
        objetivoPendiente: inicial,
        cambioEn: ahora,
        // La capa de abajo aparece primero y el colchón se arma hacia arriba.
        entradaEn: ahora + retrasoEntrada(n - 1 - i),
        opaca,
      };
    });

    // En la historia por scroll, las capas nuevas toman la apertura que marca el scroll actual.
    if (this.modoScroll) {
      this.setProgreso(this.ultimoProgreso);
    }
    this.actualizarBucle();
  }

  setAbierto(abierto: boolean): void {
    if (abierto === this.abierto) {
      return;
    }
    this.abierto = abierto;
    const ahora = performance.now();
    const n = this.capas.length;
    this.capas.forEach((capa, i) => {
      // Al abrir sube primero la capa de arriba; al cerrar baja primero la de abajo.
      const orden = abierto ? i : n - 1 - i;
      capa.cambioEn = ahora + orden * ESCALONADO_MS;
      capa.apertura.setRigidez(abierto ? RIGIDEZ_ABRIR : RIGIDEZ_CERRAR);
      capa.objetivoPendiente = abierto ? 1 : 0;
    });
    this.giro.objetivo = abierto ? GIRO_ABIERTO : 0;
    this.despertar();
  }

  /** Activa el modo en que el scroll (no el hover) controla la apertura. */
  setModoScroll(activo: boolean): void {
    this.modoScroll = activo;
    this.ubicarGrupo();
    this.despertar();
  }

  /**
   * Progreso de la historia guiada por scroll (0 a 1):
   * 0–0,15 el colchón gira hacia la vista 3/4; 0,15–0,85 cada capa se separa en su tramo.
   * Los resortes suavizan los saltos del scroll, así que se puede llamar en cada evento.
   */
  setProgreso(progreso: number): void {
    const p = Math.min(1, Math.max(0, progreso));
    this.ultimoProgreso = p;
    const n = this.capas.length;
    const tramo = (TRAMO_FIN - TRAMO_INICIO) / Math.max(1, n);
    this.capas.forEach((capa, i) => {
      const desde = TRAMO_INICIO + i * tramo;
      capa.cambioEn = 0;
      capa.objetivoPendiente = Math.min(1, Math.max(0, (p - desde) / tramo));
      capa.apertura.setRigidez(RIGIDEZ_ABRIR);
    });
    const entrada = Math.min(1, p / TRAMO_INICIO);
    this.giro.objetivo = GIRO_INICIAL_SCROLL + (GIRO_ABIERTO - GIRO_INICIAL_SCROLL) * entrada + (p - TRAMO_INICIO) * 0.25;
    this.despertar();
  }

  destruir(): void {
    cancelAnimationFrame(this.idCuadro);
    this.observadorTamano.disconnect();
    this.observadorPantalla.disconnect();
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.liberarCapas();
    this.texturas.acolchado.dispose();
    this.texturas.porosFinos.dispose();
    this.texturas.porosGruesos.dispose();
    this.sombra.geometry.dispose();
    this.sombra.material.map?.dispose();
    this.sombra.material.dispose();
    this.entorno.dispose();
    this.renderer.dispose();
  }

  private liberarCapas(): void {
    for (const capa of this.capas) {
      this.grupo.remove(capa.c3d.objeto);
      capa.c3d.liberar();
    }
    this.capas = [];
  }

  private ajustarTamano(ancho: number, alto: number): void {
    if (ancho < 1 || alto < 1) {
      return;
    }
    this.ancho = ancho;
    this.alto = alto;
    this.renderer.setSize(ancho, alto, false);
    this.camara.aspect = ancho / alto;

    // En pantallas angostas la cámara se aleja para que quepa el colchón abierto.
    const distancia = 4.4 * Math.min(1.9, Math.max(1, 1.35 / this.camara.aspect));
    const direccion = new THREE.Vector3(1.2, 1.05, 3.2).normalize();
    this.camara.position.copy(direccion.multiplyScalar(distancia));
    this.camara.lookAt(0, -0.05, 0);
    this.camara.updateProjectionMatrix();

    this.ubicarGrupo();
    this.dibujar(0);
  }

  /**
   * Modo hover: el colchón va a la izquierda y deja espacio a la derecha para las etiquetas.
   * Modo scroll: va a la derecha, porque los nombres gigantes de las capas ocupan la izquierda.
   */
  private ubicarGrupo(): void {
    const ancho = this.camara.aspect > 1.2;
    if (this.modoScroll) {
      this.grupo.position.x = ancho ? 0.55 : 0;
    } else {
      this.grupo.position.x = ancho ? -0.35 : -0.15;
    }
  }

  private get debeAnimar(): boolean {
    return this.enPantalla && !document.hidden;
  }

  /** Reinicia el bucle (al cambiar la visibilidad). */
  private actualizarBucle(): void {
    cancelAnimationFrame(this.idCuadro);
    this.idCuadro = 0;
    this.despertar();
  }

  /** Arranca el bucle solo si está detenido; se puede llamar en cada evento de scroll. */
  private despertar(): void {
    if (this.idCuadro === 0 && this.debeAnimar) {
      this.ultimoCuadro = performance.now();
      this.idCuadro = requestAnimationFrame(this.cuadro);
    }
  }

  private readonly cuadro = (ahora: number): void => {
    const dt = Math.min(Math.max((ahora - this.ultimoCuadro) / 1000, 0), 1 / 30);
    this.ultimoCuadro = ahora;
    const enMovimiento = this.dibujar(dt, ahora);

    // Con movimiento reducido no hay vaivén: el bucle se detiene cuando todo está quieto.
    this.idCuadro = enMovimiento || !this.reducirMovimiento ? requestAnimationFrame(this.cuadro) : 0;
  };

  /** Avanza la animación `dt` segundos y dibuja. Devuelve si algo sigue moviéndose. */
  private dibujar(dt: number, ahora = performance.now()): boolean {
    this.tiempo += dt;
    let enMovimiento = false;

    for (const capa of this.capas) {
      if (ahora >= capa.cambioEn) {
        capa.apertura.objetivo = capa.objetivoPendiente;
      }
      if (ahora >= capa.entradaEn) {
        capa.entrada.objetivo = 1;
      }

      // Movimiento reducido: la separación de capas salta (es un cambio de posición),
      // pero la aparición conserva su fundido de opacidad.
      if (this.reducirMovimiento) {
        capa.apertura.saltar(capa.apertura.objetivo);
      } else {
        capa.apertura.avanzar(dt);
      }
      capa.entrada.avanzar(dt);
      enMovimiento ||= !capa.apertura.enReposo || !capa.entrada.enReposo || capa.entrada.objetivo < 1 || capa.apertura.objetivo !== capa.objetivoPendiente;

      const p = capa.apertura.valor;
      const e = Math.min(1, Math.max(0, capa.entrada.valor));
      const caida = this.reducirMovimiento ? 0 : (1 - e) * CAIDA_ENTRADA;
      capa.c3d.objeto.position.y = capa.yCerrado + (capa.yAbierto - capa.yCerrado) * p + caida;
      capa.c3d.uniformes.uTiempo.value = this.tiempo;
      capa.c3d.uniformes.uApertura.value = Math.min(1, Math.max(0, p));

      if (!capa.opaca) {
        for (const material of capa.c3d.materiales) {
          material.opacity = e;
        }
        if (e > 0.995 && capa.entrada.enReposo) {
          for (const material of capa.c3d.materiales) {
            material.opacity = 1;
            // Cambiar `transparent` no requiere recompilar el shader (sin needsUpdate).
            material.transparent = false;
          }
          capa.opaca = true;
        }
      }
    }

    if (this.reducirMovimiento) {
      this.giro.saltar(this.giro.objetivo);
    } else {
      this.giro.avanzar(dt);
    }
    enMovimiento ||= !this.giro.enReposo;

    const vaiven = this.reducirMovimiento ? 0 : Math.sin(this.tiempo * 0.4) * 0.07;
    this.grupo.rotation.y = GIRO_BASE + this.giro.valor + vaiven;

    // La sombra sigue a la capa de abajo.
    const abajo = this.capas.at(-1);
    if (abajo) {
      this.sombra.position.y = abajo.c3d.objeto.position.y - abajo.grosor / 2 - 0.01;
      this.sombra.material.opacity = Math.min(1, Math.max(0, abajo.entrada.valor));
    }

    this.renderer.render(this.escena, this.camara);
    this.emitirEtiquetas();
    return enMovimiento;
  }

  private emitirEtiquetas(): void {
    if (!this.alMoverEtiquetas) {
      return;
    }
    this.grupo.updateMatrixWorld();
    const posiciones = this.capas.map((capa) => {
      // Esquina trasera derecha: es el punto del colchón que queda más a la derecha en pantalla.
      this.punto
        .set(ANCHO_COLCHON / 2, capa.c3d.objeto.position.y, -FONDO_COLCHON / 2)
        .applyMatrix4(this.grupo.matrixWorld)
        .project(this.camara);
      const visible = Math.min(1, Math.max(0, (capa.apertura.valor - 0.55) / 0.35));
      return {
        x: ((this.punto.x + 1) / 2) * this.ancho,
        y: ((1 - this.punto.y) / 2) * this.alto,
        opacidad: visible * Math.min(1, Math.max(0, capa.entrada.valor)),
      };
    });
    this.alMoverEtiquetas(posiciones);
  }
}

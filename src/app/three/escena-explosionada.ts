import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ColchonExplosionado, crearColchonExplosionado, HUECO } from './colchon-explosionado';
import { CAPAS_MOVILES, progresoCapa, suavizar } from './coreografia-explosion';
import { GiroManual } from './giro-manual';
import { Resorte } from './resorte';
import { progresoExplosion, TRAMO_INICIO } from './tramos-historia';

/** Dirección de la cámara: vista 3/4 desde arriba a la derecha, como la referencia. */
const DIRECCION_CAMARA = new THREE.Vector3(1, 0.66, 1.3).normalize();
/** Altura de la cámara (ángulo sobre el horizonte) y su rumbo, para poder inclinarla. */
const ELEVACION_CAMARA = Math.asin(DIRECCION_CAMARA.y);
const RUMBO_CAMARA = Math.atan2(DIRECCION_CAMARA.x, DIRECCION_CAMARA.z);
/** Acercamiento lento de la cámara mientras se abre el colchón (7 %). */
const ACERCAMIENTO = 0.07;
/** Giro del colchón: empieza más de frente y termina en 3/4 al abrirse. */
const GIRO_INICIAL = -0.55;
const GIRO_FINAL = 0.12;

/**
 * Colchón en vista explosionada guiado por el scroll, sobre el fondo azul noche de la página.
 * La sección llama a `setProgreso` con el avance del scroll (0 a 1); unos resortes suavizan los
 * saltos, así que se puede llamar en cada evento. Solo dibuja mientras algo se mueve.
 */
export class EscenaExplosionada {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly escena = new THREE.Scene();
  private readonly camara = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private readonly colchon: ColchonExplosionado;
  private readonly entorno: THREE.Texture;
  /** Un resorte por capa: suaviza la subida con un asentamiento muy leve, sin temblores. */
  private readonly resortes: Resorte[];
  private readonly giro = new Resorte(GIRO_INICIAL, 90, 1);
  private readonly apertura = new Resorte(0, 90, 1);
  private readonly objetivoCamara = new THREE.Vector3();
  private readonly direccionCamara = new THREE.Vector3();
  private readonly giroManual: GiroManual;
  /** Suaviza la inclinación que pide el mouse. */
  private readonly inclinacion = new Resorte(0, 220, 1);

  private explosion = 0;
  private distanciaBase = 6;
  private enPantalla = false;
  private idCuadro = 0;
  private ultimoCuadro = 0;

  private readonly observadorTamano: ResizeObserver;
  private readonly observadorPantalla: IntersectionObserver;
  private readonly alCambiarVisibilidad = () => this.despertar();

  /** Lanza un error si el navegador no soporta WebGL. */
  constructor(
    canvas: HTMLCanvasElement,
    contenedor: HTMLElement,
    private readonly reducirMovimiento: boolean,
    alPrimerGiro: () => void = () => undefined,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    // PCFSoftShadowMap ya no existe en three r187: PCFShadowMap con `radius` da la sombra suave.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.escena.environment = this.entorno;
    this.escena.environmentIntensity = 0.4;

    this.crearLuces();

    this.colchon = crearColchonExplosionado(
      Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
    );
    this.escena.add(this.colchon.grupo);
    this.resortes = this.colchon.capas.map(() => new Resorte(0, 150, 0.82));
    this.colchon.grupo.rotation.y = GIRO_INICIAL;
    this.giroManual = new GiroManual(
      canvas,
      () => this.despertar(),
      alPrimerGiro,
      reducirMovimiento,
    );

    this.observadorTamano = new ResizeObserver(([entrada]) => {
      this.ajustarTamano(entrada.contentRect.width, entrada.contentRect.height);
    });
    this.observadorTamano.observe(contenedor);
    this.observadorPantalla = new IntersectionObserver(([entrada]) => {
      this.enPantalla = entrada.isIntersecting;
      this.despertar();
    });
    this.observadorPantalla.observe(contenedor);
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);

    const caja = contenedor.getBoundingClientRect();
    this.ajustarTamano(caja.width, caja.height);
  }

  /** Avance del scroll en la sección (0 a 1). */
  setProgreso(progreso: number): void {
    const p = Math.min(1, Math.max(0, progreso));
    this.explosion = progresoExplosion(p);
    // Al entrar en la sección el colchón gira hacia la vista 3/4; luego sigue girando un poco.
    const entrada = Math.min(1, p / TRAMO_INICIO);
    this.giro.objetivo =
      GIRO_INICIAL + (GIRO_FINAL - GIRO_INICIAL) * (0.75 * entrada + 0.25 * this.explosion);
    this.apertura.objetivo = this.explosion;
    this.despertar();
  }

  destruir(): void {
    cancelAnimationFrame(this.idCuadro);
    this.idCuadro = 0;
    this.giroManual.destruir();
    this.observadorTamano.disconnect();
    this.observadorPantalla.disconnect();
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.colchon.liberar();
    this.entorno.dispose();
    this.renderer.dispose();
  }

  private crearLuces(): void {
    // Cielo nocturno: luz fría desde arriba y un suelo azul marino.
    this.escena.add(new THREE.HemisphereLight(0xdfe7ff, 0x1a2648, 1.1));

    // Luz principal de luna, suave, arriba a la derecha: es la única que proyecta sombras.
    const principal = new THREE.DirectionalLight(0xf2f5ff, 2.6);
    principal.position.set(3.5, 6.5, 3);
    principal.castShadow = true;
    principal.shadow.mapSize.set(2048, 2048);
    principal.shadow.camera.near = 1;
    principal.shadow.camera.far = 16;
    principal.shadow.camera.left = -3;
    principal.shadow.camera.right = 3;
    principal.shadow.camera.top = 3.5;
    principal.shadow.camera.bottom = -2.5;
    principal.shadow.bias = -0.0004;
    principal.shadow.normalBias = 0.02;
    principal.shadow.radius = 5;
    principal.target.position.set(0, 0.8, 0);

    // Relleno frío a la izquierda y contraluz dorado por detrás, el dorado de la marca.
    const relleno = new THREE.DirectionalLight(0xcdd9ff, 0.8);
    relleno.position.set(-5, 3, 2.5);
    const contraluz = new THREE.DirectionalLight(0xf2c46a, 1.8);
    contraluz.position.set(-2.5, 4, -5);

    this.escena.add(principal, principal.target, relleno, contraluz);
  }

  private ajustarTamano(ancho: number, alto: number): void {
    if (ancho < 1 || alto < 1) {
      return;
    }
    this.renderer.setSize(ancho, alto, false);
    this.camara.aspect = ancho / alto;
    // Distancia para que el colchón abierto quepa a lo alto; en pantallas angostas, a lo ancho.
    const alturaVisible = this.colchon.altoAbierto + 1.9;
    const porAlto = alturaVisible / 2 / Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    this.distanciaBase = porAlto * Math.max(1, 0.82 / this.camara.aspect);
    // En pantallas anchas el colchón va a la derecha: los nombres de las capas ocupan la izquierda.
    if (this.camara.aspect > 1.2) {
      this.camara.setViewOffset(ancho, alto, -ancho * 0.2, 0, ancho, alto);
    } else {
      this.camara.clearViewOffset();
    }
    this.camara.updateProjectionMatrix();
    this.despertar(true);
  }

  private despertar(forzar = false): void {
    const visible = this.enPantalla && !document.hidden;
    if (this.idCuadro === 0 && (visible || forzar)) {
      this.ultimoCuadro = performance.now();
      this.idCuadro = requestAnimationFrame(this.cuadro);
    }
  }

  private readonly cuadro = (ahora: number): void => {
    this.idCuadro = 0;
    const dt = Math.min(Math.max((ahora - this.ultimoCuadro) / 1000, 0), 1 / 30);
    this.ultimoCuadro = ahora;
    const sigue = this.avanzar(dt);
    this.renderer.render(this.escena, this.camara);
    // Solo se sigue dibujando mientras algo se mueve: en reposo no se gasta batería.
    if (sigue && this.enPantalla && !document.hidden) {
      this.idCuadro = requestAnimationFrame(this.cuadro);
    }
  };

  /** Avanza la animación `dt` segundos. Devuelve si algo sigue moviéndose. */
  private avanzar(dt: number): boolean {
    const mover = (resorte: Resorte) => {
      if (this.reducirMovimiento) {
        resorte.saltar(resorte.objetivo);
      } else {
        resorte.avanzar(dt);
      }
      return !resorte.enReposo;
    };

    let cambio = false;
    this.colchon.capas.forEach((capa, i) => {
      const resorte = this.resortes[i];
      let subida = 0;
      // La capa sube un hueco por cada capa que ya abrió el suyo debajo de ella (ella incluida).
      for (let orden = capa.orden; orden < CAPAS_MOVILES; orden++) {
        subida += progresoCapa(this.explosion, orden);
      }
      resorte.objetivo = subida * HUECO;
      cambio = mover(resorte) || cambio;
      capa.objeto.position.y = capa.yCerrado + resorte.valor;
    });

    cambio = mover(this.giro) || cambio;
    cambio = mover(this.apertura) || cambio;
    cambio = this.giroManual.avanzar(dt) || cambio;
    this.inclinacion.objetivo = this.giroManual.inclinacion;
    cambio = mover(this.inclinacion) || cambio;
    // El giro del scroll y el del usuario se suman: el colchón se queda donde lo dejaron.
    this.colchon.grupo.rotation.y = this.giro.valor + this.giroManual.giro;
    this.moverCamara();
    return cambio;
  }

  /** La cámara sube el punto de mira con el colchón y se acerca despacio al abrirse. */
  private moverCamara(): void {
    const t = suavizar(this.apertura.valor);
    // Un poco por debajo del centro: el colchón queda algo más arriba en el encuadre.
    const altoCentro =
      THREE.MathUtils.lerp(this.colchon.altoCerrado * 0.5, this.colchon.altoAbierto * 0.5, t) -
      0.15;
    this.objetivoCamara.set(0, altoCentro, 0);
    const distancia = this.distanciaBase * (1 - ACERCAMIENTO * t);
    const elevacion = ELEVACION_CAMARA + this.inclinacion.valor;
    this.direccionCamara.set(
      Math.cos(elevacion) * Math.sin(RUMBO_CAMARA),
      Math.sin(elevacion),
      Math.cos(elevacion) * Math.cos(RUMBO_CAMARA),
    );
    this.camara.position
      .copy(this.direccionCamara)
      .multiplyScalar(distancia)
      .add(this.objetivoCamara);
    this.camara.lookAt(this.objetivoCamara);
  }
}

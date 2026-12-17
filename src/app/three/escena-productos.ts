import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANCHO_REFERENCIA,
  ColchonProducto,
  crearColchonProducto,
  LARGO,
  TelaProducto,
} from './colchon-producto';
import type { EspeciePajaro } from './dibujo-pajaros';
import { GiroManual } from './giro-manual';
import { PajaroProducto } from './pajaro-producto';
import { Resorte } from './resorte';

/** Vista 3/4 desde arriba, como las fotos del catálogo. */
const DIRECCION_CAMARA = new THREE.Vector3(1, 0.62, 1.35).normalize();
const ELEVACION_CAMARA = Math.asin(DIRECCION_CAMARA.y);
const RUMBO_CAMARA = Math.atan2(DIRECCION_CAMARA.x, DIRECCION_CAMARA.z);
/** Giro de reposo: el costado largo hacia el frente, como en las fotos. */
const GIRO_REPOSO = -0.35;
/** Al aparecer la sección por primera vez, el colchón llega dando media vuelta. */
const GIRO_ENTRADA = -2.4;

export interface ModeloEscena {
  id: string;
  tela: TelaProducto;
  altoCm: number;
  /** Pájaro que llega volando y se posa en el colchón. */
  pajaro: EspeciePajaro;
}

/** Un colchón en pantalla: entra o sale con su propio resorte de aparición. */
interface ColchonEnEscena {
  id: string;
  colchon: ColchonProducto;
  materiales: THREE.Material[];
  aparicion: Resorte;
  /** Hacia qué lado gira al entrar o salir (1 o -1). */
  sentido: number;
  pajaro: PajaroProducto;
}

/** Percha del pájaro en coordenadas del colchón: el borde delantero, cerca de la esquina. */
const PERCHA_X = LARGO / 2 - 0.22;
const PERCHA_Z = ANCHO_REFERENCIA / 2 - 0.005;

/**
 * Escena del catálogo: un colchón a la vez con su tela real, que se gira con el mouse o el dedo.
 * Al cambiar de modelo, el anterior sale girando y desvaneciéndose mientras entra el nuevo.
 * Solo dibuja mientras algo se mueve.
 */
export class EscenaProductos {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly escena = new THREE.Scene();
  private readonly camara = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private readonly entorno: THREE.Texture;
  private readonly cargador = new THREE.TextureLoader();
  private readonly cache = new Map<
    string,
    Promise<{ arriba: THREE.Texture; lado: THREE.Texture }>
  >();
  private readonly giroManual: GiroManual;
  private readonly inclinacion = new Resorte(0, 220, 1);
  private readonly entrada: Resorte;
  private readonly escalaAncho = new Resorte(1, 140, 0.8);
  private readonly direccionCamara = new THREE.Vector3();
  private readonly objetivoCamara = new THREE.Vector3(0, 0.12, 0);
  private readonly anisotropia: number;

  private colchones: ColchonEnEscena[] = [];
  /** Pájaros en escena, incluidos los que se están yendo. */
  private pajaros: PajaroProducto[] = [];
  private readonly rayo = new THREE.Raycaster();
  private readonly puntero = new THREE.Vector2();
  private pedido = 0;
  private sentidoCambio = 1;
  private distancia = 6;
  private enPantalla = false;
  private yaEntro = false;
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
    alPrimerGiro: () => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // Neutral respeta el color real de la tela (ACES la volvía beige).
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.anisotropia = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.escena.environment = this.entorno;
    this.escena.environmentIntensity = 0.3;
    this.crearLuces();

    this.entrada = new Resorte(reducirMovimiento ? 0 : GIRO_ENTRADA, 40, 1);
    this.giroManual = new GiroManual(
      canvas,
      () => this.despertar(),
      alPrimerGiro,
      reducirMovimiento,
    );
    canvas.addEventListener('click', this.alTocar);
    canvas.addEventListener('pointermove', this.alPasar);

    this.observadorTamano = new ResizeObserver(([e]) =>
      this.ajustarTamano(e.contentRect.width, e.contentRect.height),
    );
    this.observadorTamano.observe(contenedor);
    this.observadorPantalla = new IntersectionObserver(
      ([e]) => {
        this.enPantalla = e.isIntersecting;
        // La vuelta de llegada se hace una sola vez, cuando la sección se ve por primera vez.
        if (this.enPantalla && !this.yaEntro) {
          this.yaEntro = true;
          this.entrada.objetivo = 0;
        }
        this.despertar();
      },
      { threshold: 0.35 },
    );
    this.observadorPantalla.observe(contenedor);
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);

    const caja = contenedor.getBoundingClientRect();
    this.ajustarTamano(caja.width, caja.height);
  }

  /** Muestra un modelo. `sentido` 1 si se avanzó en la lista, -1 si se retrocedió. */
  async mostrar(modelo: ModeloEscena, sentido = 1): Promise<void> {
    const pedido = ++this.pedido;
    this.sentidoCambio = sentido;
    const texturas = await this.cargarTexturas(modelo);
    // Si mientras cargaba se eligió otro modelo, este ya no se muestra.
    if (
      pedido !== this.pedido ||
      this.colchones.some((c) => c.id === modelo.id && c.aparicion.objetivo === 1)
    ) {
      return;
    }

    for (const c of this.colchones) {
      c.aparicion.objetivo = 0;
      c.sentido = -sentido;
      c.pajaro.irse();
    }
    const colchon = crearColchonProducto(texturas, modelo.tela, modelo.altoCm);
    const materiales: THREE.Material[] = [];
    colchon.grupo.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) {
        materiales.push(...(Array.isArray(m) ? m : [m]));
      }
    });
    const primero = this.colchones.length === 0;
    const aparicion = new Resorte(primero || this.reducirMovimiento ? 1 : 0, 120, 0.9);
    aparicion.objetivo = 1;
    // El pájaro llega cuando el colchón ya está en su sitio (el primero, tras la vuelta de entrada).
    const pajaro = new PajaroProducto(
      modelo.pajaro,
      this.camara,
      (destino) =>
        colchon.cuerpo.localToWorld(destino.set(PERCHA_X, colchon.alto + 0.004, PERCHA_Z)),
      this.reducirMovimiento,
      primero ? 1.1 : 0.35,
    );
    this.pajaros.push(pajaro);
    this.escena.add(pajaro.sprite);
    this.colchones.push({ id: modelo.id, colchon, materiales, aparicion, sentido, pajaro });
    this.escena.add(colchon.grupo);
    this.despertar(true);
  }

  /** Ancho del colchón en centímetros (cambia al elegir la medida). */
  setAncho(cm: number): void {
    this.escalaAncho.objetivo = cm / 100 / ANCHO_REFERENCIA;
    this.despertar();
  }

  destruir(): void {
    cancelAnimationFrame(this.idCuadro);
    this.idCuadro = 0;
    this.giroManual.destruir();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('click', this.alTocar);
    canvas.removeEventListener('pointermove', this.alPasar);
    this.pajaros.forEach((p) => p.liberar());
    this.pajaros = [];
    this.observadorTamano.disconnect();
    this.observadorPantalla.disconnect();
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.colchones.forEach((c) => c.colchon.liberar());
    this.colchones = [];
    void Promise.all(this.cache.values()).then((lista) =>
      lista.forEach((t) => {
        t.arriba.dispose();
        t.lado.dispose();
      }),
    );
    this.entorno.dispose();
    this.renderer.dispose();
  }

  private cargarTexturas(
    modelo: ModeloEscena,
  ): Promise<{ arriba: THREE.Texture; lado: THREE.Texture }> {
    let promesa = this.cache.get(modelo.id);
    if (!promesa) {
      const cargar = async (url: string) => {
        const t = await this.cargador.loadAsync(url);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = this.anisotropia;
        t.wrapS = THREE.RepeatWrapping;
        return t;
      };
      promesa = Promise.all([cargar(modelo.tela.arriba), cargar(modelo.tela.lado)]).then(
        ([arriba, lado]) => ({ arriba, lado }),
      );
      this.cache.set(modelo.id, promesa);
    }
    return promesa;
  }

  private crearLuces(): void {
    this.escena.add(new THREE.HemisphereLight(0xe6ecff, 0x1a2648, 0.7));

    const principal = new THREE.DirectionalLight(0xffffff, 1.25);
    principal.position.set(3, 6, 3.5);
    principal.castShadow = true;
    principal.shadow.mapSize.set(1024, 1024);
    principal.shadow.camera.near = 1;
    principal.shadow.camera.far = 14;
    principal.shadow.camera.left = -2;
    principal.shadow.camera.right = 2;
    principal.shadow.camera.top = 2;
    principal.shadow.camera.bottom = -2;
    principal.shadow.bias = -0.0004;
    principal.shadow.normalBias = 0.02;
    principal.shadow.radius = 5;

    const relleno = new THREE.DirectionalLight(0xcdd9ff, 0.9);
    relleno.position.set(-5, 3, 2.5);
    // Contraluz dorado de la marca: dibuja el borde del colchón contra el azul.
    const contraluz = new THREE.DirectionalLight(0xf2c46a, 2.2);
    contraluz.position.set(-2.5, 0.8, -5);

    // Piso invisible que solo recibe la sombra.
    const piso = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.ShadowMaterial({ color: 0x050a18, opacity: 0.35 }),
    );
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;

    this.escena.add(principal, relleno, contraluz, piso);
  }

  private ajustarTamano(ancho: number, alto: number): void {
    if (ancho < 1 || alto < 1) {
      return;
    }
    this.renderer.setSize(ancho, alto, false);
    this.camara.aspect = ancho / alto;
    // Que quepa el colchón King (2 m de ancho) girado en cualquier ángulo.
    const diagonal = Math.hypot(LARGO, 2.0);
    const mitadFov = THREE.MathUtils.degToRad(this.camara.fov / 2);
    const porAlto = (diagonal * 0.34) / Math.tan(mitadFov);
    const porAncho = (diagonal * 0.46) / (Math.tan(mitadFov) * this.camara.aspect);
    this.distancia = Math.max(porAlto, porAncho);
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
    if (sigue && this.enPantalla && !document.hidden) {
      this.idCuadro = requestAnimationFrame(this.cuadro);
    }
  };

  private avanzar(dt: number): boolean {
    const mover = (r: Resorte) => {
      if (this.reducirMovimiento) {
        r.saltar(r.objetivo);
      } else {
        r.avanzar(dt);
      }
      return !r.enReposo;
    };

    let cambio = this.giroManual.avanzar(dt);
    this.inclinacion.objetivo = this.giroManual.inclinacion;
    cambio = mover(this.inclinacion) || cambio;
    cambio = mover(this.entrada) || cambio;
    cambio = mover(this.escalaAncho) || cambio;

    const giro = GIRO_REPOSO + this.entrada.valor + this.giroManual.giro;
    for (const c of [...this.colchones]) {
      cambio = mover(c.aparicion) || cambio;
      const v = THREE.MathUtils.clamp(c.aparicion.valor, 0, 1.2);
      const falta = 1 - Math.min(v, 1);
      c.colchon.grupo.rotation.y = giro + falta * 0.9 * c.sentido;
      c.colchon.grupo.position.y = falta * 0.22;
      c.colchon.grupo.scale.setScalar(0.94 + 0.06 * Math.min(v, 1));
      c.colchon.cuerpo.scale.z = this.escalaAncho.valor;
      const transparente = v < 0.995;
      for (const m of c.materiales) {
        // La sombra de contacto (MeshBasicMaterial) siempre es transparente.
        if (m.transparent !== transparente && !(m instanceof THREE.MeshBasicMaterial)) {
          m.transparent = transparente;
          m.needsUpdate = true;
        }
        m.opacity = Math.min(v, 1);
      }
      // El que terminó de salir se quita y se libera.
      if (c.aparicion.objetivo === 0 && v < 0.01) {
        this.escena.remove(c.colchon.grupo);
        c.colchon.liberar();
        this.colchones = this.colchones.filter((x) => x !== c);
      }
    }

    const elevacion = ELEVACION_CAMARA + this.inclinacion.valor;
    this.direccionCamara.set(
      Math.cos(elevacion) * Math.sin(RUMBO_CAMARA),
      Math.sin(elevacion),
      Math.cos(elevacion) * Math.cos(RUMBO_CAMARA),
    );
    this.camara.position
      .copy(this.direccionCamara)
      .multiplyScalar(this.distancia)
      .add(this.objetivoCamara);
    this.camara.lookAt(this.objetivoCamara);
    this.camara.updateMatrixWorld();

    // Los pájaros van después del colchón y la cámara: su percha y su vuelo dependen de ambos.
    for (const c of this.colchones) {
      c.colchon.grupo.updateMatrixWorld(true);
    }
    for (const p of [...this.pajaros]) {
      cambio = p.avanzar(dt) || cambio;
      if (p.terminado) {
        this.escena.remove(p.sprite);
        p.liberar();
        this.pajaros = this.pajaros.filter((x) => x !== p);
      }
    }
    return cambio;
  }

  /** Pájaro posado bajo el puntero, si lo hay. */
  private pajaroEn(evento: MouseEvent): PajaroProducto | undefined {
    const caja = this.renderer.domElement.getBoundingClientRect();
    this.puntero.set(
      ((evento.clientX - caja.left) / caja.width) * 2 - 1,
      -((evento.clientY - caja.top) / caja.height) * 2 + 1,
    );
    this.rayo.setFromCamera(this.puntero, this.camara);
    return this.pajaros.find(
      (p) => p.posado && this.rayo.intersectObject(p.sprite, false).length > 0,
    );
  }

  /** Un toque (no un arrastre) sobre el pájaro lo espanta. */
  private readonly alTocar = (evento: MouseEvent): void => {
    if (this.giroManual.fueArrastre) {
      return;
    }
    const pajaro = this.pajaroEn(evento);
    if (pajaro) {
      pajaro.espantar();
      this.renderer.domElement.classList.remove('sobre-pajaro');
      this.despertar();
    }
  };

  /** Con mouse, la mano indica que el pájaro se puede tocar. */
  private readonly alPasar = (evento: PointerEvent): void => {
    if (evento.pointerType !== 'mouse' || this.giroManual.arrastrando) {
      return;
    }
    this.renderer.domElement.classList.toggle('sobre-pajaro', !!this.pajaroEn(evento));
  };
}

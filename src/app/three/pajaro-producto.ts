import * as THREE from 'three';
import { dibujarPajaro, EspeciePajaro, PosePajaro } from './dibujo-pajaros';

/** Alto del pájaro en la escena (metros). Más grande que uno real para que se vea bien. */
const ALTO: Record<EspeciePajaro, number> = { buho: 0.36, pechirrojo: 0.26, carcajada: 0.34 };
/** Duraciones en segundos. */
const DURACION_LLEGADA = 1.6;
const DURACION_SALIDA = 0.9;
const DURACION_IDA = 1.1;
/** Tiempo de cada aleteo (dos cuadros por aleteo). */
const ALETEO = 0.085;

type Estado = 'esperando' | 'llegando' | 'posado' | 'espantado' | 'yendose' | 'fuera';

const suave = (t: number) => 1 - Math.pow(1 - t, 3);
const suaveDoble = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Curva cuadrática de Bézier entre a y b pasando cerca de c. */
function bezier(
  a: THREE.Vector3,
  c: THREE.Vector3,
  b: THREE.Vector3,
  t: number,
  destino: THREE.Vector3,
): THREE.Vector3 {
  const u = 1 - t;
  return destino
    .copy(a)
    .multiplyScalar(u * u)
    .addScaledVector(c, 2 * u * t)
    .addScaledVector(b, t * t);
}

/**
 * Pájaro ilustrado que llega volando y se posa en el borde del colchón. Es un sprite: siempre
 * mira a la cámara, con tres cuadros (posado, ala arriba, ala abajo) para aletear.
 * La posición de la percha se pide en cada cuadro, así acompaña al colchón cuando gira.
 */
export class PajaroProducto {
  readonly sprite: THREE.Sprite;
  private readonly texturas: Record<PosePajaro, THREE.CanvasTexture>;
  private readonly material: THREE.SpriteMaterial;
  private readonly alto: number;
  private estado: Estado = 'esperando';
  private tiempo = 0;
  private espera: number;
  private readonly desde = new THREE.Vector3();
  private readonly control = new THREE.Vector3();
  private readonly hacia = new THREE.Vector3();
  private readonly percha = new THREE.Vector3();
  private readonly anterior = new THREE.Vector3();
  private readonly enPantalla = new THREE.Vector3();
  private mirada = -1;
  private pose: PosePajaro = 'alaArriba';

  constructor(
    especie: EspeciePajaro,
    private readonly camara: THREE.Camera,
    /** Escribe en el vector la posición de la percha (borde del colchón) en coordenadas del mundo. */
    private readonly calcularPercha: (destino: THREE.Vector3) => void,
    private readonly sinMovimiento: boolean,
    espera = 0,
  ) {
    const crear = (pose: PosePajaro) => {
      const t = new THREE.CanvasTexture(dibujarPajaro(especie, pose));
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    this.texturas = {
      posado: crear('posado'),
      alaArriba: crear('alaArriba'),
      alaAbajo: crear('alaAbajo'),
    };
    this.material = new THREE.SpriteMaterial({
      map: this.texturas.alaArriba,
      transparent: true,
      toneMapped: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    // Las patas en el borde de abajo del dibujo: el sprite se apoya en la percha.
    this.sprite.center.set(0.5, 0);
    this.alto = ALTO[especie];
    this.sprite.scale.set(this.alto, this.alto, 1);
    this.sprite.visible = false;
    this.espera = espera;
    if (sinMovimiento) {
      this.estado = 'posado';
      this.espera = 0;
      this.ponerPose('posado');
      this.sprite.visible = true;
    }
  }

  get posado(): boolean {
    return this.estado === 'posado';
  }

  get terminado(): boolean {
    return this.estado === 'fuera';
  }

  /** Al tocarlo: se espanta, da una vuelta y regresa a la percha. */
  espantar(): void {
    if (this.estado !== 'posado' || this.sinMovimiento) {
      return;
    }
    this.estado = 'espantado';
    this.tiempo = 0;
    this.desde.copy(this.sprite.position);
    this.puntoLejano(this.hacia, -1.1, 1.3, 0.4);
    this.control.copy(this.desde).lerp(this.hacia, 0.5).y += 0.5;
  }

  /** Al cambiar de modelo: se va volando y desaparece. */
  irse(): void {
    if (this.estado === 'fuera' || this.estado === 'yendose') {
      return;
    }
    if (this.estado === 'esperando' || this.sinMovimiento) {
      this.estado = 'fuera';
      this.sprite.visible = false;
      return;
    }
    this.estado = 'yendose';
    this.tiempo = 0;
    this.desde.copy(this.sprite.position);
    this.puntoLejano(this.hacia, -2.8, 2.2, 0);
    this.control.copy(this.desde).lerp(this.hacia, 0.4).y += 0.6;
  }

  /** Avanza `dt` segundos. Devuelve si sigue moviéndose. */
  avanzar(dt: number): boolean {
    this.calcularPercha(this.percha);
    switch (this.estado) {
      case 'esperando':
        this.espera -= dt;
        if (this.espera <= 0) {
          this.empezarLlegada();
        }
        return true;
      case 'posado':
        this.sprite.position.copy(this.percha);
        this.ponerPose('posado');
        this.mirar(-1);
        return false;
      case 'fuera':
        return false;
    }

    this.tiempo += dt;
    this.anterior.copy(this.sprite.position);
    if (this.estado === 'llegando') {
      const t = Math.min(this.tiempo / DURACION_LLEGADA, 1);
      // La percha se mueve con el colchón: el final de la curva la sigue en vivo.
      bezier(this.desde, this.control, this.percha, suave(t), this.sprite.position);
      if (t >= 1) {
        this.estado = 'posado';
        this.sprite.position.copy(this.percha);
        this.ponerPose('posado');
        this.mirar(-1);
        return false;
      }
      // Al final planea con las alas abiertas, como frenando para posarse.
      this.aletear(t > 0.82 ? 'alaArriba' : null);
    } else if (this.estado === 'espantado') {
      const t = Math.min(this.tiempo / DURACION_SALIDA, 1);
      bezier(this.desde, this.control, this.hacia, suaveDoble(t), this.sprite.position);
      this.aletear(null);
      if (t >= 1) {
        // Desde el punto lejano vuelve a la percha.
        this.desde.copy(this.sprite.position);
        this.control.copy(this.desde).lerp(this.percha, 0.5).y += 0.45;
        this.estado = 'llegando';
        this.tiempo = 0;
      }
    } else if (this.estado === 'yendose') {
      const t = Math.min(this.tiempo / DURACION_IDA, 1);
      bezier(this.desde, this.control, this.hacia, t * t, this.sprite.position);
      this.aletear(null);
      if (t >= 1) {
        this.estado = 'fuera';
        this.sprite.visible = false;
        return false;
      }
    }

    // Mira hacia donde vuela (en pantalla).
    this.enPantalla.copy(this.sprite.position).project(this.camara);
    const antes = this.anterior.project(this.camara);
    const dx = this.enPantalla.x - antes.x;
    if (Math.abs(dx) > 1e-4) {
      this.mirar(dx > 0 ? 1 : -1);
    }
    return true;
  }

  liberar(): void {
    Object.values(this.texturas).forEach((t) => t.dispose());
    this.material.dispose();
  }

  private empezarLlegada(): void {
    this.estado = 'llegando';
    this.tiempo = 0;
    this.sprite.visible = true;
    this.puntoLejano(this.desde, 2.6, 1.7, -0.6);
    this.sprite.position.copy(this.desde);
    this.control.copy(this.desde).lerp(this.percha, 0.55);
    this.control.y += 0.35;
  }

  /** Punto fuera del colchón, relativo a la cámara: `derecha` y `arriba` en metros. */
  private puntoLejano(
    destino: THREE.Vector3,
    derecha: number,
    arriba: number,
    fondo: number,
  ): void {
    const derechaCamara = new THREE.Vector3().setFromMatrixColumn(this.camara.matrixWorld, 0);
    const adelante = new THREE.Vector3().setFromMatrixColumn(this.camara.matrixWorld, 2);
    destino
      .copy(this.percha)
      .addScaledVector(derechaCamara, derecha)
      .addScaledVector(adelante, fondo);
    destino.y += arriba;
  }

  private aletear(fija: PosePajaro | null): void {
    const cuadro = Math.floor(this.tiempo / ALETEO) % 2 === 0 ? 'alaArriba' : 'alaAbajo';
    this.ponerPose(fija ?? cuadro);
  }

  private ponerPose(pose: PosePajaro): void {
    if (pose !== this.pose) {
      this.pose = pose;
      this.material.map = this.texturas[pose];
    }
  }

  /** -1 mira a la izquierda (como está dibujado), 1 a la derecha. */
  private mirar(sentido: number): void {
    if (sentido !== this.mirada) {
      this.mirada = sentido;
      this.sprite.scale.x = this.alto * -sentido;
    }
  }
}

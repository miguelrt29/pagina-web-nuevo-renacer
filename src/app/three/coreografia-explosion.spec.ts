import { capaActiva, progresoCapa } from './coreografia-explosion';

describe('coreografía de la vista explosionada', () => {
  it('empieza cerrada y termina con todas las capas separadas', () => {
    for (let orden = 0; orden < 4; orden++) {
      expect(progresoCapa(0, orden)).toBe(0);
      expect(progresoCapa(1, orden)).toBe(1);
    }
  });

  it('separa primero la cubierta y al final el núcleo', () => {
    expect(progresoCapa(0.1, 0)).toBeGreaterThan(0);
    expect(progresoCapa(0.1, 3)).toBe(0);
    expect(progresoCapa(0.6, 0)).toBe(1);
    expect(progresoCapa(0.6, 3)).toBeGreaterThan(0);
  });

  it('resalta la capa que se está separando y la base al final', () => {
    expect(capaActiva(0)).toBe(-1);
    expect(capaActiva(0.1)).toBe(0);
    expect(capaActiva(0.6)).toBe(3);
    expect(capaActiva(1)).toBe(4);
  });
});

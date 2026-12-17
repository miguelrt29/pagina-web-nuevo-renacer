import { pasoHistoria, progresoExplosion } from './tramos-historia';

describe('pasoHistoria', () => {
  it('muestra la introducción antes de que empiecen a separarse las capas', () => {
    expect(pasoHistoria(0, 4)).toBe(-1);
    expect(pasoHistoria(0.14, 4)).toBe(-1);
  });

  it('recorre las capas en orden, cada una en su propio tramo', () => {
    expect(pasoHistoria(0.16, 4)).toBe(0);
    expect(pasoHistoria(0.4, 4)).toBe(1);
    expect(pasoHistoria(0.6, 4)).toBe(2);
    expect(pasoHistoria(0.84, 4)).toBe(3);
  });

  it('termina con todas las capas abiertas', () => {
    expect(pasoHistoria(0.85, 4)).toBe(4);
    expect(pasoHistoria(1, 2)).toBe(2);
  });
});

describe('progresoExplosion', () => {
  it('abre el colchón solo entre el inicio y el fin de los tramos', () => {
    expect(progresoExplosion(0.1)).toBe(0);
    expect(progresoExplosion(0.5)).toBeCloseTo(0.5);
    expect(progresoExplosion(0.9)).toBe(1);
  });
});

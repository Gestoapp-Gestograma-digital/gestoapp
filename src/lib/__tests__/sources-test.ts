import { CALCULATION_SOURCES, SOURCE_IDS, SOURCES } from '../sources';

describe('fuentes', () => {
  test('cada cálculo cita al menos una fuente existente', () => {
    for (const calc of CALCULATION_SOURCES) {
      expect(calc.sources.length).toBeGreaterThan(0);
      for (const id of calc.sources) expect(SOURCE_IDS).toContain(id);
    }
  });

  test('cada fuente tiene enlaces https', () => {
    for (const id of SOURCE_IDS) {
      const source = SOURCES[id];
      expect(source.id).toBe(id);
      expect(source.links.length).toBeGreaterThan(0);
      for (const link of source.links) expect(link.url).toMatch(/^https:\/\//);
    }
  });

  test('cubre los cálculos que muestra la app', () => {
    expect(CALCULATION_SOURCES.map((calc) => calc.name)).toEqual([
      'Fecha probable de parto',
      'Edad gestacional',
      'Discordancia entre FUM y ecografía',
      'Trimestres',
      'Concepción aproximada',
    ]);
  });
});

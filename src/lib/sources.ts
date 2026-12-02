/**
 * Fuentes de los cálculos clínicos, para la pantalla Configuración › Fuentes.
 * Si cambia un cálculo de gestation.ts, revisar que la fuente y la descripción sigan valiendo.
 */

export const SOURCE_IDS = ['acog700', 'oms2016'] as const;

export type SourceId = (typeof SOURCE_IDS)[number];

export type SourceLink = {
  label: string;
  url: string;
};

export type Source = {
  id: SourceId;
  /** Cita corta para mostrar junto a cada cálculo. */
  short: string;
  /** Cita completa, en el formato habitual de la referencia. */
  citation: string;
  links: SourceLink[];
};

export const SOURCES: Record<SourceId, Source> = {
  acog700: {
    id: 'acog700',
    short: 'ACOG, Committee Opinion n.º 700',
    citation:
      'American College of Obstetricians and Gynecologists, American Institute of Ultrasound in Medicine y Society for Maternal-Fetal Medicine. Committee Opinion No. 700: Methods for Estimating the Due Date. Obstet Gynecol. 2017;129(5). doi:10.1097/AOG.0000000000002046. Reafirmada en 2025.',
    links: [
      {
        label: 'Texto completo (Obstetrics & Gynecology)',
        url: 'https://journals.lww.com/greenjournal/fulltext/10.1097/aog.0000000000002046~committee-opinion-no-700-methods-for-estimating-the-due-date',
      },
      {
        label: 'ACOG',
        url: 'https://www.acog.org/clinical/guidance/committee-opinion/2017/05/methods-for-estimating-the-due-date',
      },
      {
        label: 'PubMed (PMID 28426621)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/28426621/',
      },
    ],
  },
  oms2016: {
    id: 'oms2016',
    short: 'OMS, recomendaciones sobre atención prenatal (2016)',
    citation:
      'Organización Mundial de la Salud. WHO recommendations on antenatal care for a positive pregnancy experience. Ginebra: OMS; 2016. Recomendación B.2.4.',
    links: [
      {
        label: 'OMS',
        url: 'https://www.who.int/publications/i/item/9789241549912',
      },
    ],
  },
};

export type CalculationSource = {
  /** Qué calcula la app. */
  name: string;
  /** Cómo lo calcula, en una o dos oraciones. */
  method: string;
  sources: SourceId[];
};

/** Cada cálculo que muestra la app y de dónde sale. */
export const CALCULATION_SOURCES: CalculationSource[] = [
  {
    name: 'Fecha probable de parto',
    method: '280 días después del primer día de la FUM (regla de Naegele).',
    sources: ['acog700'],
  },
  {
    name: 'Edad gestacional',
    method:
      'Días transcurridos desde la FUM. Si hay una ecografía cargada, se usa la edad gestacional que midió la ecografía.',
    sources: ['acog700', 'oms2016'],
  },
  {
    name: 'Discordancia entre FUM y ecografía',
    method:
      'Se señala cuando la diferencia supera 5 días con una ecografía de hasta 8 s 6 d; 7 días entre 9 s 0 d y 15 s 6 d; 10 días entre 16 s 0 d y 21 s 6 d; 14 días entre 22 s 0 d y 27 s 6 d, y 21 días desde las 28 s 0 d.',
    sources: ['acog700'],
  },
  {
    name: 'Trimestres',
    method: 'El primero llega hasta las 13 s 6 d, el segundo hasta las 27 s 6 d y el tercero empieza a las 28 s 0 d.',
    sources: ['acog700'],
  },
  {
    name: 'Concepción aproximada',
    method:
      '14 días después de la FUM. Supone un ciclo de 28 días con ovulación el día 14, la misma convención que usa la regla de los 280 días.',
    sources: ['acog700'],
  },
];

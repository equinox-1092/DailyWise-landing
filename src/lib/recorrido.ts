import { MUNDO, VIDEO } from './rutas';

/**
 * Siete paradas y seis tramos. `x` es el encuadre horizontal (object-position, en %) de cada parada:
 * `ancho` para el video a pantalla completa y `alto` para la escena recortada de las pantallas verticales.
 */
export const PARADAS = [
  { id: 'inicio', still: '0-hero', scroll: 1.2, x: { ancho: 0, alto: 73 } },
  { id: 'ingreso', still: '1-ingreso', scroll: 0.9, x: { ancho: 25, alto: 62 } },
  { id: 'presupuesto', still: '2-presupuesto', scroll: 0.9, x: { ancho: 0, alto: 51 } },
  { id: 'gasto', still: '3-gasto', scroll: 0.9, x: { ancho: 0, alto: 56 } },
  { id: 'racha', still: '4-racha', scroll: 0.9, x: { ancho: 0, alto: 73 } },
  { id: 'meta', still: '5-meta', scroll: 0.9, x: { ancho: 60, alto: 73 } },
  { id: 'cierre', still: '6-cierre', scroll: 1.4, x: { ancho: 0, alto: 50 } },
];
/** Pantallas de alto de scroll por tramo. Los seis clips duran lo mismo (5.167 s). */
export const TRAMO = 1.2;
export const ALTO_TOTAL = PARADAS.reduce((s, p) => s + p.scroll, 0) + TRAMO * (PARADAS.length - 1) + 1;

export const CONFIG = {
  connScroll: TRAMO,
  crossfade: 0.07,
  sections: PARADAS.map((p) => ({ id: p.id, still: `${MUNDO}/${p.still}.webp`, stillMobile: `${MUNDO}/${p.still}-m.webp`, scroll: p.scroll, x: p.x })),
  connectors: [1, 2, 3, 4, 5, 6].map((n) => `${VIDEO}/clip-${n}.mp4`),
  connectorsMobile: [1, 2, 3, 4, 5, 6].map((n) => `${VIDEO}/clip-${n}-m.mp4`),
};

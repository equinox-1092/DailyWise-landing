/** Respuestas de "¿Me alcanza?". Van aparte porque son los únicos textos que también viajan al navegador. */
export type Idioma = 'es' | 'en';

const es = {
  queda: 'Hoy te quedaría',
  pasa: 'Hoy te pasarías por',
  manana: (m: string) => `Mañana: ${m} por día`,
  no: 'Todavía no te alcanza',
  si: 'Sí, te alcanza',
  ajustes: 'Te alcanza, con ajustes',
  espera: 'Mejor espera',
  riesgo: 'En riesgo',
  protector: (n: number) => `En riesgo: te queda ${n} protector`,
  sigue: (n: number) => `Sigue: ${n} días`,
  caro: 'Cuesta más de lo que tienes disponible',
  usarias: 'Usarías tu ahorro, pagos fijos o colchón',
  metaSigue: (f: string) => `Sigue para el ${f}`,
  metaPasa: (f: string) => `Podría pasar al ${f}`,
};
const en: typeof es = {
  queda: 'Left for today',
  pasa: 'Over today by',
  manana: (m) => `Tomorrow: ${m} a day`,
  no: 'You cannot afford it yet',
  si: 'Yes, you can afford it',
  ajustes: 'You can, with adjustments',
  espera: 'Better to wait',
  riesgo: 'At risk',
  protector: (n) => `At risk: you have ${n} shield left`,
  sigue: (n) => `Stays alive: ${n} days`,
  caro: 'It costs more than you have available',
  usarias: 'You would dip into savings, bills or your cushion',
  metaSigue: (f) => `Still on track for ${f}`,
  metaPasa: (f) => `Could move to ${f}`,
};
export const ALCANZA = { es, en };

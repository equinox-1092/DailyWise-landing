import { ALCANZA, type Idioma } from '../i18n/alcanza';

/**
 * Datos de ejemplo de toda la landing, en céntimos. Los usan las pantallas y la demo, así ninguna cifra se contradice.
 * Las fórmulas son las de la app (docs/ARCHITECTURE.md, sección 3).
 */
export const EJEMPLO = {
  disponible: 112_000,
  ahorroPendiente: 15_000,
  pagosFijos: 24_000,
  colchon: 10_000,
  dias: 14,
  racha: 12,
  protectores: 1,
  ingreso: 120_000,
  gasto: 1_250,
  meta: { nombre: 'Laptop', total: 240_000, ahorrado: 168_000, porDia: 800 },
  hoy: Date.UTC(2026, 11, 16),
};

export const libre = EJEMPLO.disponible - EJEMPLO.ahorroPendiente - EJEMPLO.pagosFijos - EJEMPLO.colchon;
/** 63 000 / 14 = S/ 45.00 */
export const presupuestoHoy = Math.floor(libre / EJEMPLO.dias);
export const diasMeta = Math.ceil((EJEMPLO.meta.total - EJEMPLO.meta.ahorrado) / EJEMPLO.meta.porDia);

export const soles = (c: number) => `S/ ${(c / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
export const fecha = (dias: number, idioma: Idioma = 'es') => {
  const d = new Date(EJEMPLO.hoy + dias * 86_400_000);
  // En inglés el mes va en letras: 05/01 se leería como 1 de mayo.
  if (idioma === 'en') return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const dd = (n: number) => String(n).padStart(2, '0');
  return `${dd(d.getUTCDate())}/${dd(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

export type Luz = 'verde' | 'ambar' | 'rojo';
export interface Resultado { luz: Luz; titulo: string; hoy: string; hoyTitulo: string; manana: string; racha: string; meta: string }

/** Mismas reglas que "¿Me alcanza?" en la app. El efecto en la meta es un ejemplo: supone que el exceso sale de tus aportes. */
export const meAlcanza = (precio: number, idioma: Idioma = 'es'): Resultado => {
  const t = ALCANZA[idioma];
  const { racha, protectores, disponible, dias, meta } = EJEMPLO;
  const queda = presupuestoHoy - precio;
  const manana = (gasto: number) => Math.max(0, Math.floor((libre - gasto) / (dias - 1)));
  const base = {
    hoyTitulo: queda >= 0 ? t.queda : t.pasa,
    hoy: soles(Math.abs(queda)),
    manana: t.manana(soles(manana(precio))),
  };
  if (precio > disponible)
    return { ...base, luz: 'rojo', titulo: t.no, racha: t.riesgo, meta: t.caro };
  if (queda >= 0)
    return { ...base, luz: 'verde', titulo: t.si, racha: t.sigue(racha), meta: t.metaSigue(fecha(diasMeta, idioma)) };
  const rachaTexto = t.protector(protectores);
  if (manana(precio) <= 0)
    return { ...base, luz: 'rojo', titulo: t.espera, racha: rachaTexto, meta: t.usarias };
  return {
    ...base, luz: 'ambar', titulo: t.ajustes, racha: rachaTexto,
    meta: t.metaPasa(fecha(diasMeta + Math.ceil(-queda / meta.porDia), idioma)),
  };
};

/** Acepta "35", "35.5" y "1,200.00". null si no es un monto válido. */
export const leerMonto = (texto: string): number | null => {
  const limpio = texto.replace(/s\/|\s/gi, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(limpio)) return null;
  const c = Math.round(Number(limpio) * 100);
  return c > 0 ? c : null;
};

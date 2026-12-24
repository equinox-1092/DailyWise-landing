import es from './es';
import en from './en';
import type { Idioma } from './alcanza';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Cada página en los dos idiomas. El español va en la raíz. */
export const PAGINAS = {
  inicio: { es: `${base}/`, en: `${base}/en/` },
  privacidad: { es: `${base}/privacidad/`, en: `${base}/en/privacy/` },
  terminos: { es: `${base}/terminos/`, en: `${base}/en/terms/` },
};
export type Pagina = keyof typeof PAGINAS;

/** Se usa con `Astro.currentLocale`. */
export const idiomaDe = (l?: string): Idioma => (l === 'en' ? 'en' : 'es');
export const textos = (l?: string) => ({ es, en })[idiomaDe(l)];

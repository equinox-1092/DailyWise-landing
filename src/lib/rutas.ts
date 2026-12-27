const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Raíces de los recursos. Un solo lugar para cambiarlas. */
export const RECURSOS = `${base}/dw`;
export const VIDEO = `${base}/video`;
export const MUNDO = `${base}/world`;
export const SECCIONES = `${base}/secciones`;
export const WISE = `${base}/wise`;

/** Pantallas que reciben imágenes y videos en 2560 × 1440 (sufijo -2k). */
export const GRANDE = '(pointer: fine) and ((min-width: 2000px) or ((min-width: 1000px) and (min-resolution: 1.5dppx)))';

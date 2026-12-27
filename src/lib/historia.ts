/** La historia se fija solo si hay movimiento y alto suficiente. Historia.astro y hero.css repiten esta consulta. */
export const CONSULTA_FIJA = '(prefers-reduced-motion: no-preference) and (min-height: 480px)';

/** Dónde empieza cada capítulo después del primero. Un poco antes de la fracción exacta, para que ese punto ya muestre el nuevo. */
export const cortes = (n: number) => Array.from({ length: n - 1 }, (_, i) => (i + 1) / n - 0.005);

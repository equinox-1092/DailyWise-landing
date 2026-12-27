const TOPE = 2.2; // cuánto puede ensancharse una palabra

/** Cada palabra se estira solo a lo ancho hasta llenar su columna. offsetWidth ignora `scale`: siempre es el ancho natural. */
export function ajustarPalabras(palabras: HTMLElement[]) {
  const anchos = palabras.map((el) => [el.parentElement!.clientWidth, el.offsetWidth]);
  palabras.forEach((el, i) => {
    const [columna, natural] = anchos[i];
    if (natural) el.style.setProperty('--headline-width', Math.min(TOPE, columna / natural).toFixed(4));
  });
}

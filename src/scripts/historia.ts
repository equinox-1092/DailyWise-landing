import { CONSULTA_FIJA, cortes } from '../lib/historia';
import { ajustarPalabras } from './palabras';
import type { Telefono } from './telefono3d';

const SUAVE = 0.09; // parte del camino que avanza en cada cuadro de 60 Hz

/** Historia fijada: el scroll gira el teléfono y elige un capítulo. La usan el hero de la portada y /wise. */
export function historia(sec: HTMLElement) {
  const marco = sec.querySelector<HTMLElement>('[data-marco]')!;
  const lienzo = sec.querySelector<HTMLCanvasElement>('[data-lienzo]')!;
  const capitulos = [...sec.querySelectorAll<HTMLElement>('[data-capitulo]')];
  const puntos = [...sec.querySelectorAll<HTMLElement>('[data-punto]')];
  const palabras = [...sec.querySelectorAll<HTMLElement>('[data-palabra]')];
  const cartas = [...sec.querySelectorAll<HTMLImageElement>('[data-carta]')];
  const total = capitulos.length, CORTES = cortes(total);
  const FILA = 1 - 0.48 / total; // avance en que entran las demás pantallas
  const parada = (i: number) => (i ? (i + 0.28) / total : 0); // a dónde salta cada punto: su texto ya asentado
  const numero = sec.querySelector('[data-numero]'), nombre = sec.querySelector('[data-nombre]');
  const flechas = [...sec.querySelectorAll<HTMLButtonElement>('[data-ir]')];
  const olas = [...sec.querySelectorAll<HTMLElement>('[data-ola]')];
  const fija = matchMedia(CONSULTA_FIJA);
  let telefono: Telefono | undefined;
  let p = 0, cap = 0, antes = 0, cuadro = 0, visible = false;

  const recorrido = () => sec.offsetHeight - marco.offsetHeight;
  const avance = () => Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / (recorrido() || 1)));

  const ajustar = () => ajustarPalabras(palabras);

  /** El color nuevo entra como una ola por el lado hacia donde se avanza. Si llega otro a mitad de camino, espera y solo cuenta el último. */
  let fluye = false, turno = 0, sigue: [string, number] | undefined;
  function verter(tono: string, lado: number) {
    if (fluye) { sigue = [tono, lado]; return; }
    if (tono === sec.dataset.tono) return;
    if (!olas.length || !fija.matches || !visible) { sec.dataset.tono = tono; return; }
    fluye = true;
    const ola = olas[turno++ % 2], capas = [...ola.querySelectorAll('svg')];
    ola.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    ola.dataset.tono = tono;
    ola.style.cssText = `display:block;z-index:${turno};transform:scaleX(${lado})`;
    ola.querySelectorAll('i').forEach((g, k) => g.animate([{ transform: 'translate(105vw,0) scale(.5)' }, { transform: `translate(${38 - k * 9}vw,${k % 2 ? 9 : -12}vh) scale(1)`, offset: 0.55 }, { transform: 'translate(-30vw,14vh) scale(.7)' }], { duration: 900, delay: k * 30, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' }));
    const pasos = capas.map((el, k) => el.animate([{ transform: `translate(78%,${k % 2 ? 7 : -7}%)` }, { transform: `translate(-20%,${k % 2 ? -7 : 7}%)` }], { duration: 820, delay: k * 11, easing: 'cubic-bezier(.6,.02,.2,1)', fill: 'both' }));
    pasos.at(-1)!.finished.then(() => {
      sec.dataset.tono = tono;
      ola.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).finished.then(() => { ola.style.display = 'none'; }, () => {});
      fluye = false;
      if (sigue) { const [otro, hacia] = sigue; sigue = undefined; verter(otro, hacia); }
    }, () => {});
  }

  /** Dibuja las olas una vez, casi transparentes y con la página quieta: así la primera de verdad no pierde cuadros. */
  function calentar() {
    if (fluye) return;
    olas.forEach((ola) => { ola.style.cssText = 'display:block;opacity:.004'; ola.querySelectorAll('svg').forEach((el) => { el.style.transform = 'none'; }); });
    setTimeout(() => olas.forEach((ola) => { if (!fluye) ola.style.cssText = ''; ola.querySelectorAll('svg').forEach((el) => { el.style.transform = ''; }); }), 120);
  }

  /** Color, contador y flechas del capítulo actual. */
  function rotular(lado = 1) {
    const tono = capitulos[cap].dataset.tono;
    if (destino === cap) destino = -1;
    if (tono && destino < 0) verter(tono, lado);
    capitulos.forEach((el, i) => el.classList.toggle('antes', i < cap));
    if (numero) numero.textContent = String(cap + 1);
    if (nombre) nombre.textContent = puntos[cap].getAttribute('aria-label');
    flechas.forEach((b) => { b.disabled = cap + +b.dataset.ir! < 0 || cap + +b.dataset.ir! >= total; });
  }

  // Un salto de varias paradas trae una sola ola, la del destino: las de paso se omiten.
  let destino = -1, corte = 0;
  function irA(i: number, behavior: ScrollBehavior = 'smooth') {
    destino = i;
    clearTimeout(corte);
    corte = window.setTimeout(() => { if (destino >= 0) { destino = -1; rotular(); } }, 1500); // el salto se interrumpió
    scrollTo({ top: sec.getBoundingClientRect().top + scrollY + parada(i) * recorrido(), behavior });
  }

  function cambiar(n: number) {
    const lado = n > cap ? 1 : -1;
    capitulos[cap].classList.remove('activo');
    puntos[cap].removeAttribute('aria-current');
    cap = n;
    capitulos[cap].classList.add('activo');
    puntos[cap].setAttribute('aria-current', 'step');
    sec.dataset.cap = String(cap);
    rotular(lado);
    ajustar();
  }

  function paso(ahora: number) {
    const dt = Math.min(100, ahora - antes);
    antes = ahora;
    const meta = avance();
    // Con la rueda en la portada, Lenis ya pone el retraso: aquí se reduce para no sumar dos.
    const suave = document.documentElement.classList.contains('lenis-smooth') ? 0.3 : SUAVE;
    p = Math.abs(meta - p) < 0.0004 ? meta : p + (meta - p) * (1 - (1 - suave) ** (dt / (1000 / 60)));
    const n = CORTES.filter((x) => p >= x).length;
    if (n !== cap) cambiar(n);
    sec.classList.toggle('fila', p > FILA);
    telefono?.dibujar(p, ahora);
    cuadro = requestAnimationFrame(paso);
  }

  function andar() {
    cancelAnimationFrame(cuadro);
    if (!visible || document.hidden || !fija.matches) return;
    antes = performance.now();
    cuadro = requestAnimationFrame(paso);
  }

  puntos.forEach((el, i) => el.addEventListener('click', (e) => {
    if (!fija.matches) return;
    e.preventDefault();
    e.stopPropagation(); // dw.ts también mueve los enlaces internos
    irA(i);
  }));
  // Las tarjetas de la fila final que llevan a otra parada. La que va a otra sección la mueve dw.ts.
  sec.querySelectorAll<HTMLAnchorElement>('[data-salto]').forEach((a) => a.addEventListener('click', (e) => {
    const i = capitulos.findIndex((el) => `#${el.id}` === a.hash);
    if (i < 0) return;
    e.preventDefault();
    e.stopPropagation();
    irA(i);
  }));
  flechas.forEach((b) => b.addEventListener('click', () => irA(Math.min(total - 1, Math.max(0, cap + +b.dataset.ir!)))));
  // Con teclado, un enlace de otro capítulo trae su capítulo.
  capitulos.forEach((el, i) => el.addEventListener('focusin', () => { if (fija.matches && i !== cap) irA(i, 'instant'); }));
  // Un enlace directo a un capítulo (#racha) lleva a su tramo del scroll.
  const llegar = () => {
    const i = capitulos.findIndex((el) => el.id && `#${el.id}` === location.hash);
    if (i >= 0 && fija.matches) setTimeout(() => irA(i, 'instant')); // después del salto propio del navegador
  };
  if (document.readyState === 'complete') llegar(); else addEventListener('load', llegar, { once: true });
  addEventListener('hashchange', llegar);

  document.fonts.ready.then(ajustar);
  addEventListener('resize', () => { rotular(); ajustar(); }); // dw.ts lo lanza al cambiar de idioma: las palabras miden distinto
  new ResizeObserver(() => { ajustar(); telefono?.medir(); }).observe(marco);
  document.addEventListener('visibilitychange', andar);
  fija.addEventListener('change', andar);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; andar(); }).observe(sec);

  // Three.js se pide solo cuando la historia está cerca. Si falla, quedan los teléfonos planos de cada capítulo.
  const cerca = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || !fija.matches) return;
    cerca.disconnect();
    // Primero termina de cargar lo que ya se ve.
    if (document.readyState !== 'complete') await new Promise((listo) => addEventListener('load', listo, { once: true }));
    // Preparar el 3D ocupa al navegador unas décimas: espera a que termine la carga animada para no trabarla.
    if (sec.closest('.cargando')) await new Promise((listo) => addEventListener('dw-abierta', listo, { once: true }));
    try {
      const { telefono3d } = await import('./telefono3d');
      telefono = await telefono3d(lienzo, capitulos.map((c) => ({ src: c.dataset.src, titulo: c.dataset.pantalla! })));
    } catch (error) {
      console.warn('La historia sigue sin 3D: no se pudo iniciar.', error);
      return;
    }
    p = avance();
    telefono.dibujar(p, performance.now());
    sec.classList.add('tridi');
    calentar();
    cartas.forEach((img) => { img.loading = 'eager'; });
    lienzo.addEventListener('webglcontextlost', () => sec.classList.remove('tridi'));
    lienzo.addEventListener('webglcontextrestored', () => sec.classList.add('tridi'));
    addEventListener('pagehide', (ev) => { if (!ev.persisted) telefono?.cerrar(); });
  }, { rootMargin: '75% 0px' });
  cerca.observe(sec);
}

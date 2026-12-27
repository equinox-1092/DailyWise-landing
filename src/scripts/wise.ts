/**
 * Wise sigue el cursor. Un clip con el giro de izquierda a derecha: X elige el momento; Y, cuánto baja la mirada.
 * wise-pose.ts deforma el cuadro para que la pose sea exacta en cada refresco. El clip está codificado con todos los cuadros clave.
 */
import { posador } from './wise-pose';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

const SUAVE = 0.09; // parte del camino que avanza en cada cuadro de 60 Hz
const BAJA = [0.5, 0.92]; // alturas de la sección entre las que Wise baja la mirada poco a poco
const ESPERA = 3000; // ms sin cursor antes de mirar solo
const VUELTA = quieto ? 24000 : 10000; // ms de una mirada completa, ida y vuelta

// Gesto según el botón que se está por tocar: ojo izquierdo cerrado, derecho cerrado, ojos más abiertos, rubor.
const GESTOS: Record<string, number[]> = { apk: [1, 1, 0, 1], github: [0, 1, 1, 0.6] }; // sonríe con los ojos; guiña
const CALMA = [0, 0, 0, 0];
const FLOTA = 0.022, RITMO = (2 * Math.PI) / 3.4; // cuánto sube, en partes del alto, y una vuelta cada 3.4 s

const limita = (n: number) => Math.min(1, Math.max(0, n));
const suave = (n: number) => limita(n) ** 2 * (3 - 2 * limita(n));
const llega = (de: number, a: number, k: number, fin: number) => (Math.abs(a - de) < fin ? a : de + (a - de) * k);

/** `escena` tiene un <video> con data-src y data-movil, y data-vertical con la consulta que elige el clip móvil. */
export function wise(escena: HTMLElement) {
  const v = escena.querySelector('video')!;
  let x = 0.5, meta = 0.5; // 0 = izquierda, 1 = derecha
  let baja = 0, abajo = 0; // 0 = a nivel, 1 = mirando abajo
  let pose: ReturnType<typeof posador> = null;
  let ultimo = performance.now(), antes = ultimo;
  let fase: number | null = null; // null = manda el cursor
  let cuadro = 0, visible = true;
  let boton = '', gesto = CALMA, suelta = 0;

  /** Con el mouse o el teclado sobre un botón, Wise cambia de gesto. Al tocar con el dedo, dura un momento. */
  function reaccionar(e: Event) {
    clearTimeout(suelta);
    boton = (e.type !== 'focusout' && (e.target as Element).closest?.<HTMLElement>('[data-gesto]')?.dataset.gesto) || '';
    if (boton && (e as PointerEvent).pointerType === 'touch') suelta = window.setTimeout(() => { boton = ''; }, 1800);
  }

  /** Pose de este instante: flota siempre; con el APK además da saltitos y con GitHub inclina la punta. */
  function vida(ahora: number, cuadros: number) {
    const meta = GESTOS[boton] ?? CALMA;
    gesto = gesto.map((g, i) => llega(g, meta[i], 1 - 0.8 ** cuadros, 0.002));
    if (quieto) return { alza: 0, punta: 0, monedas: [0, 0, 0], gesto };
    const t = ahora / 1000, alegre = Math.min(gesto[0], gesto[1]);
    return {
      alza: FLOTA * (0.5 - 0.5 * Math.cos(t * RITMO)) + 0.012 * alegre * Math.abs(Math.sin(t * 6)),
      punta: 0.006 * Math.sin(t * RITMO - 1.1) + 0.014 * gesto[2],
      monedas: [0, 2.1, 4.2].map((f) => 0.009 * Math.sin(t * 1.5 + f)),
      gesto,
    };
  }

  function mirar(e: PointerEvent) {
    if (quieto) return;
    // Se mide desde donde está Wise: el borde izquierdo es 0, él es 0.5 y el borde derecho es 1.
    const r = escena.getBoundingClientRect(), s = escena.parentElement!.getBoundingClientRect();
    const c = r.left + r.width / 2;
    meta = limita(e.clientX < c ? (0.5 * e.clientX) / c : 0.5 + (0.5 * (e.clientX - c)) / (innerWidth - c));
    abajo = suave(((e.clientY - s.top) / s.height - BAJA[0]) / (BAJA[1] - BAJA[0]));
    ultimo = performance.now();
    fase = null;
  }

  function paso(ahora: number) {
    const dt = Math.min(100, ahora - antes);
    antes = ahora;
    if (boton) {
      ultimo = ahora; // no se distrae mientras hay un botón señalado
      meta = Math.min(0.6, Math.max(0.28, meta)); // de perfil, el gesto no se vería entero
    }
    if (ahora - ultimo > ESPERA) {
      fase ??= Math.acos(1 - 2 * x); // empieza donde estaba mirando
      fase += (dt / VUELTA) * 2 * Math.PI;
      meta = (1 - Math.cos(fase)) / 2;
      const vuelta = (fase / (2 * Math.PI)) % 2;
      abajo = suave((vuelta - 1.02) / 0.16) * suave((1.5 - vuelta) / 0.16); // una mirada abajo cada dos vueltas
    }
    const cuadros = dt / (1000 / 60);
    x = llega(x, meta, 1 - (1 - SUAVE) ** cuadros, 0.0005);
    baja = llega(baja, abajo, 1 - 0.88 ** cuadros, 0.002);
    if (pose?.viva()) {
      // Primero se dibuja el cuadro que ya llegó y después se pide otro.
      pose.dibuja(x, baja, vida(ahora, cuadros));
      pose.busca(x);
    } else if (!v.seeking && Math.abs(v.currentTime - x * (v.duration - 0.05)) > 0.015) v.currentTime = x * (v.duration - 0.05); // sin WebGL: solo el giro
    escena.dataset.modo = fase === null ? 'cursor' : 'solo';
    cuadro = requestAnimationFrame(paso);
  }

  function andar() {
    cancelAnimationFrame(cuadro);
    if (!visible || document.hidden) return;
    antes = performance.now();
    cuadro = requestAnimationFrame(paso);
  }

  /** El clip entero en memoria: así cada salto es inmediato y no depende de la red. */
  async function cargar() {
    const r = await fetch(matchMedia(escena.dataset.vertical!).matches ? v.dataset.movil! : v.dataset.src!);
    if (!r.ok) throw new Error(`${r.status} ${r.url}`);
    const listo = new Promise<void>((si, no) => { v.onloadeddata = () => si(); v.onerror = () => no(v.error); });
    v.src = URL.createObjectURL(await r.blob());
    // iOS no decodifica el primer cuadro de un video en pausa hasta que se reproduce una vez.
    v.play().then(() => v.pause()).catch(() => {});
    await listo;
  }

  async function iniciar() {
    try {
      await cargar();
    } catch (e) {
      console.warn('Wise se queda quieto: no se pudo cargar el video.', e);
      return;
    }
    const primero = new Promise((si) => v.addEventListener('seeked', si, { once: true }));
    v.currentTime = 0.5 * (v.duration - 0.05); // la misma pose que la imagen fija
    await primero;
    pose = posador(v);
    if (pose) { pose.dibuja(0.5, 0, vida(0, 0)); escena.append(pose.lienzo); }
    escena.classList.add('viva');
    ultimo = performance.now();
    addEventListener('pointermove', mirar, { passive: true });
    addEventListener('pointerdown', mirar, { passive: true });
    for (const t of ['pointerover', 'focusin', 'focusout']) document.addEventListener(t, reaccionar, { passive: true });
    document.addEventListener('visibilitychange', andar);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; andar(); }).observe(escena);
  }

  // Los clips se piden cuando la escena está cerca y la página ya cargó, para no retrasar el texto ni la imagen fija.
  const cerca = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    cerca.disconnect();
    if (document.readyState === 'complete') iniciar();
    else addEventListener('load', iniciar, { once: true });
  }, { rootMargin: '100% 0px' });
  cerca.observe(escena);
}

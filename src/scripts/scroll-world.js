/* ============================================================================
   scroll-world: motor de recorrido con scroll, adaptado de
   references/scrub-engine.js (skill scroll-world 0.8.0).

   Se conserva: carga de clips como Blob, búsqueda sin acumular seeks, activación
   de video en iOS, encodes móviles y los resize que ignoran la barra de URL.

   Cambios para esta landing:
   - El escenario es sticky dentro del contenedor (antes fixed): hay página debajo.
   - Adopta el HTML de Astro (textos, primer still, anclas) en vez de crearlo.
   - Los stills no se escalan: tienen que coincidir con el cuadro del video.
   - Las escenas se apilan por orden y la que entra se funde encima.
   - `x` por parada: encuadre horizontal, interpolado durante cada tramo.
   - Ambilight de 36x64 en pantallas verticales, donde la escena no llena la pantalla.
   - Sin nav, marca, partículas ni CSS inyectado: los estilos están en dw.css.
   - Con movimiento reducido o ahorro de datos solo quedan los stills.
   ========================================================================== */

import { GRANDE } from '../lib/rutas';

/** Pantalla vertical o casi cuadrada: escena arriba y texto debajo. Igual que en dw.css. */
const VERTICAL = '(max-aspect-ratio: 5/4)';

export function mountScrollWorld(container, config) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const smallMQ = matchMedia('(max-width: 860px)');
  const verticalMQ = matchMedia(VERTICAL);
  const isMobile = () => coarse || smallMQ.matches;
  const SECTIONS = config.sections;
  const CONNECTORS = quieto ? [] : config.connectors;
  const N = SECTIONS.length;

  const stage = container.querySelector('[data-escenas]');
  const copies = [...container.querySelectorAll('[data-parada]')];
  const anchors = [...container.querySelectorAll('[data-ancla]')];
  const route = [...container.querySelectorAll('[data-ruta] a')];
  const avance = container.querySelector('[data-avance]');
  const canvas = container.querySelector('[data-ambilight]');
  const ctx = canvas.getContext('2d');

  // ---- cadena de segmentos: parada0, tramo0, parada1, ... ----
  const SEGMENTS = [];
  SECTIONS.forEach((s, i) => {
    s._seg = { kind: 'dive', si: i, w: s.scroll, still: s.still, stillM: s.stillMobile };
    SEGMENTS.push(s._seg);
    if (i < N - 1 && CONNECTORS[i]) {
      SEGMENTS.push({ kind: 'conn', si: i, w: config.connScroll, clip: CONNECTORS[i], clipM: config.connectorsMobile[i] });
    }
  });

  SEGMENTS.forEach((s, i) => {
    Object.assign(s, { video: null, loading: false, ready: false, cur: 0, target: 0, visible: false });
    if (i === 0) { s.el = stage.querySelector('[data-escena]'); s.img = s.el.querySelector('img'); s.app = s.el.querySelector('[data-app]'); return; }
    s.el = document.createElement('div');
    s.el.className = 'dw-escena';
    s.el.style.zIndex = String(i);
    if (s.kind === 'dive') {
      s.img = document.createElement('img');
      s.img.alt = ''; s.img.decoding = 'async';
      s.img.addEventListener('load', () => pintarLuz());
      s.app = document.createElement('img');
      s.app.alt = ''; s.app.decoding = 'async';
      s.el.append(s.img, s.app);
    }
    stage.appendChild(s.el);
  });

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  let vh = innerHeight, laidOutW = innerWidth, top0 = 0, end = 0, active = -1, ticking = false, frame = 0;

  function layout() {
    vh = innerHeight;
    laidOutW = innerWidth;
    let off = 0;
    SEGMENTS.forEach((s) => { s.start = off * vh; off += s.w; s.end = off * vh; });
    end = off * vh;
    container.style.height = `${end + 2 * vh}px`; // la pantalla extra deja la última escena fija mientras sube la frase
    // Al pulsar un enlace se llega con el texto ya visible y la cámara quieta.
    anchors.forEach((a, i) => { a.style.top = i === 0 ? '0' : `${SECTIONS[i]._seg.start + SECTIONS[i].scroll * 0.35 * vh}px`; });
    encuadrar();
    read();
  }

  const encuadre = (i) => SECTIONS[i].x[verticalMQ.matches ? 'alto' : 'ancho'];
  /** El encuadre sigue al tiempo del video, no al scroll, para que ambos lleguen juntos a la parada. */
  function encuadreDe(s) {
    if (s.kind === 'dive') return encuadre(s.si);
    return encuadre(s.si) + (encuadre(s.si + 1) - encuadre(s.si)) * smooth(s.cur);
  }
  function encuadrar() {
    SEGMENTS.forEach((s) => { const m = s.video || s.img; if (m) m.style.objectPosition = `${encuadreDe(s)}% 50%`; if (s.app) s.app.style.objectPosition = `${encuadreDe(s)}% 50%`; });
  }

  // Se decide una sola vez, para que las paradas y los tramos tengan siempre la misma nitidez.
  const grande = matchMedia(GRANDE).matches;
  const en2k = (ruta) => (grande ? ruta.replace(/(\.\w+)$/, '-2k$1') : ruta);

  function loadStill(s) {
    if (!s.img || s.img.src) return;
    s.img.src = isMobile() ? s.stillM : en2k(s.still);
    s.app.src = s.img.src.replace(/(-m|-2k)?\.webp$/, '-app$1.webp');
  }

  function loadClip(s) {
    if (s.loading || !s.clip) return;
    s.loading = true;
    fetch(isMobile() ? s.clipM : en2k(s.clip))
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.src = URL.createObjectURL(blob);
        v.addEventListener('loadedmetadata', () => { s.ready = true; encuadrar(); read(); });
        // El video aparece cuando ya pintó un cuadro real: en iOS, antes de eso se ve vacío.
        v.addEventListener('seeked', () => { v.classList.add('on'); pintarLuz(); });
        v.addEventListener('loadeddata', () => { v.pause(); if (userReady) primeVideo(v); });
        s.el.appendChild(v);
        s.video = v;
      })
      .catch(() => { s.loading = false; });   // queda el still de la parada anterior
  }

  function read() {
    ticking = false;
    top0 = container.getBoundingClientRect().top + scrollY;
    const y = scrollY - top0, fade = config.crossfade * vh;
    let ci = 0;
    SEGMENTS.forEach((s, i) => { if (y >= s.start) ci = i; });

    // Primero lo más cercano al scroll.
    SEGMENTS.map((s) => ({ s, d: Math.max(s.start - y, y - s.end, 0) }))
      .filter(({ d }) => d < 2 * vh)
      .sort((a, b) => a.d - b.d)
      .forEach(({ s }) => { loadStill(s); loadClip(s); });

    SEGMENTS.forEach((s, i) => {
      s.target = clamp((y - s.start) / (s.end - s.start));
      const op = i === 0 ? 1 : smooth((y - s.start) / fade);
      // Dos capas debajo bastan: el tramo anterior y, si no cargó, el still de su parada.
      s.visible = op > 0 && i >= ci - 2;
      s.el.style.opacity = op;
      s.el.style.visibility = s.visible ? 'visible' : 'hidden';
      // La pantalla del teléfono se enciende al llegar y se apaga antes de que arranque el video, que no la trae.
      if (s.app && !quieto) s.app.style.opacity = Math.min(i === 0 ? 1 : smooth((y - s.start) / (0.3 * vh)), i === SEGMENTS.length - 1 ? 1 : smooth((s.end - y) / (0.25 * vh)));
    });

    copies.forEach((c, i) => {
      const s = SECTIONS[i]._seg;
      const antes = i === 0 ? -Infinity : s.start - y, despues = i === N - 1 ? -Infinity : y - s.end;
      // Con tramos, el texto se queda toda la parada y se va al arrancar la cámara. Sin tramos, se releva dentro.
      const fuera = Math.max(antes, despues) + (quieto ? 0.15 * vh : 0);
      const op = smooth(1 - fuera / ((quieto ? 0.15 : 0.35) * vh));
      c.style.opacity = op;
      c.style.transform = quieto ? 'none' : `translateY(${(1 - op) * (antes > 0 ? 28 : -28)}px)`;
      c.style.pointerEvents = op > 0.5 ? 'auto' : 'none';
      c._op = op;
    });

    const cur = SEGMENTS[ci];
    avance.style.transform = `scaleX(${(cur.si + (cur.kind === 'conn' ? 0.5 + cur.target / 2 : cur.target * (cur.si === N - 1 ? 1 : 0.5))) / N})`;
    const near = cur.kind === 'conn' && cur.target > 0.5 ? cur.si + 1 : cur.si;
    if (near !== active) {
      active = near;
      route.forEach((a, k) => (k === near ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
    }
    wake();
    pintarLuz();
  }

  function wake() { if (!frame) frame = requestAnimationFrame(raf); }
  function raf() {
    frame = 0;
    const eps = isMobile() ? 0.02 : 0.008;
    let sigue = false;
    SEGMENTS.forEach((s) => {
      if (!s.ready) return;
      // Nunca se pide otro cuadro mientras el decodificador resuelve el anterior.
      if (s.video.seeking) { sigue = true; return; }
      const dif = s.target - s.cur;
      if (Math.abs(dif) < 0.0005) s.cur = s.target; else { s.cur += dif * 0.18; sigue = true; }
      const t = clamp(s.cur, 0, 0.999) * (s.video.duration || 1);
      if (Math.abs(s.video.currentTime - t) > eps) {
        s.video.currentTime = t;
        s.video.style.objectPosition = `${encuadreDe(s)}% 50%`;
        sigue = true;
      }
    });
    if (sigue) wake();
  }

  /** Copia el cuadro visible en 36x64: los colores del borde coinciden siempre con los de la escena. */
  function pintarLuz() {
    if (!verticalMQ.matches) return;
    for (let i = SEGMENTS.length - 1; i >= 0; i--) {
      const s = SEGMENTS[i];
      if (!s.visible || Number(s.el.style.opacity) < 0.5) continue;
      const m = s.video?.classList.contains('on') ? s.video : s.img;
      const w = m && (m.videoWidth || m.naturalWidth), h = m && (m.videoHeight || m.naturalHeight);
      if (!w) continue;
      const ancho = Math.min(w, (h * stage.clientWidth) / stage.clientHeight);
      ctx.drawImage(m, ((w - ancho) * encuadreDe(s)) / 100, 0, ancho, h, 0, 0, 36, 64);
      return;
    }
  }

  // iOS necesita un gesto antes de pintar un video sin sonido: se activa cada clip con play y pause.
  let userReady = false;
  function primeVideo(v) {
    if (!isMobile() || !v) return;
    v.play().then(() => v.pause()).catch(() => {});
  }
  function onFirstGesture() {
    if (userReady) return;
    userReady = true;
    SEGMENTS.forEach((s) => primeVideo(s.video));
  }
  addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
  addEventListener('touchstart', onFirstGesture, { once: true, passive: true });

  // Con teclado se puede llegar a un control de una parada que no se ve: se va a esa parada.
  copies.forEach((c, i) => c.addEventListener('focusin', () => {
    if (c._op < 0.9) scrollTo({ top: top0 + (parseFloat(anchors[i].style.top) || 0), behavior: 'instant' });
  }));

  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(read); } }, { passive: true });
  // En táctil, la barra de URL dispara resize solo de alto: recalcular ahí haría saltar la página.
  addEventListener('resize', () => { if (!(coarse && innerWidth === laidOutW)) layout(); });
  addEventListener('orientationchange', layout);
  container.classList.add('dw-mundo-on');
  layout();
  // El alto definitivo se conoce ahora: se repite el salto al enlace con el que se abrió la página.
  if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
}

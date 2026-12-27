import Lenis from 'lenis';
import { ajustarPalabras } from './palabras';
import { wise } from './wise';
import { leerMonto, meAlcanza, soles, type Resultado } from '../lib/ejemplo';

const raiz = document.querySelector<HTMLElement>('.dw')!;
const $ = <T extends Element = HTMLElement>(s: string, en: ParentNode = raiz) => en.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, en: ParentNode = raiz) => [...en.querySelectorAll<T>(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Desplazamiento con retraso suave para la rueda. En táctil queda el del sistema, que ya tiene inercia. */
const lenis = quieto ? null : new Lenis({ lerp: 0.12, autoRaf: true });
// Un clic, una tecla o un cambio de foco mueven la página por su cuenta: se corta lo que quede del deslizamiento para que no la devuelva.
if (lenis) ['pointerdown', 'keydown', 'focusin'].forEach((e) => addEventListener(e, () => { if (lenis.isScrolling === 'smooth') { lenis.stop(); lenis.start(); } }, true));

/* Enlaces a secciones con el mouse o el dedo. Cerca: se desliza. Lejos: sale, se funde y llega deslizándose, sin pasar 20 pantallas a toda velocidad.
   Con teclado (detail 0) y con movimiento reducido queda el salto del navegador. */
const principal = $('main');
let viaje = 0;
if (lenis && principal) raiz.addEventListener('click', (e) => {
  const a = (e.target as Element).closest('a');
  if (!a?.hash || a.pathname !== location.pathname || !e.detail || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const destino = document.getElementById(a.hash.slice(1));
  if (!destino) return;
  e.preventDefault();
  const este = ++viaje;
  const suaviza = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2), frena = (x: number) => 1 - (1 - x) ** 4;
  const meta = () => destino.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(destino).scrollMarginTop);
  // Al llegar se fija el hash: el navegador guarda la visita y mueve ahí el punto de foco, sin que la página se mueva.
  const llegar = (duration: number, easing: (x: number) => number) => lenis.scrollTo(meta(), { duration, easing, onComplete: () => { if (location.hash !== a.hash) location.hash = a.hash; } });
  const d = meta() - scrollY, lado = Math.sign(d);
  if (Math.abs(d) < 3 * innerHeight) { llegar(0.7 + (0.35 * Math.abs(d)) / innerHeight, suaviza); return; }
  lenis.scrollTo(scrollY + lado * 0.3 * innerHeight, { duration: 0.5, easing: suaviza });
  const sale = principal.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
  sale.onfinish = () => {
    if (este !== viaje) { sale.cancel(); return; } // otro clic lo reemplazó
    lenis.scrollTo(meta() - lado * 0.55 * innerHeight, { immediate: true });
    llegar(1.1, frena);
    principal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
    sale.cancel();
  };
});

/* Menú móvil: se cierra al elegir un destino. Escape y el toque fuera los resuelve popover. */
const menu = $('#dw-menu');
menu?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) menu.hidePopover(); });

/* Entrada de cada bloque, una sola vez */
const ver = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('on');
  ver.unobserve(e.target);
}), { rootMargin: '0px 0px -12% 0px' });
$$('[data-entra]').forEach((el) => ver.observe(el));

/* Cabecera: marca la sección que cruza el centro de la pantalla. */
const enlaces = $$<HTMLAnchorElement>('.dw-cab nav a');
const seccion = new IntersectionObserver((es) => es.forEach((e) => enlaces.forEach((a) => {
  if (a.hash === `#${e.target.id}`) a.toggleAttribute('aria-current', e.isIntersecting);
  if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true');
})), { rootMargin: '-50% 0px -50% 0px' });
new Set(enlaces.map((a) => a.hash)).forEach((h) => { const el = h && document.getElementById(h.slice(1)); if (el) seccion.observe(el); });

/* Palabras gigantes: cada una llena su columna. Las del hero las mide historia.ts. */
const grandes = $$('.dw-palabra').filter((el) => !el.closest('[data-historia]'));
const ajustarGrandes = () => ajustarPalabras(grandes);
document.fonts.ready.then(ajustarGrandes);
addEventListener('resize', ajustarGrandes);

/* Comparador claro y oscuro: una sola línea corta el teléfono y la escena. `elegido` es la posición de la barra y `abierto` cuánto mostró ya el scroll. */
const osc = $('[data-oscuro]'), noche = $('[data-noche]'), linea = $('[data-linea]'), perilla = $('[data-perilla]'), comparar = $<HTMLInputElement>('[data-comparar]'), tel = $('[data-telefono]');
let elegido = 50, abierto = 1;
const cortar = () => {
  if (!osc || !noche || !linea || !perilla || !comparar || !tel) return;
  const escena = noche.offsetWidth, ancho = tel.offsetWidth, izq = tel.offsetLeft;
  // La perilla para a 36 px del borde. En el último 10 % la línea sigue sola hasta el borde de la pantalla y el modo queda completo.
  const borde = (36 / ancho) * 100, en = (v: number) => borde + (v / 100) * (100 - 2 * borde), px = (v: number) => izq + (en(v) / 100) * ancho;
  const corte = elegido < 10 ? (px(10) * elegido) / 10 : elegido > 90 ? escena - ((escena - px(90)) * (100 - elegido)) / 10 : px(elegido);
  const x = escena - (escena - corte) * abierto, enTel = Math.min(100, Math.max(0, ((x - izq) / ancho) * 100));
  noche.style.clipPath = `inset(0 0 0 ${x}px)`;
  osc.style.clipPath = `inset(0 0 0 ${enTel}%)`;
  linea.style.transform = `translateX(${enTel}%)`;
  perilla.style.transform = `translateX(${Math.min(100 - borde, 100 - (100 - en(elegido)) * abierto)}%)`;
  comparar.setAttribute('aria-valuetext', `${Math.round(elegido)} ${comparar.dataset.valor}`);
};
comparar?.addEventListener('input', () => { elegido = +comparar.value; cortar(); });
if (comparar) { comparar.value = '50'; cortar(); }

const tope = (v: number) => Math.min(1, Math.max(0, v));
const suave = (p: number, a: number, b: number) => { const t = tope((p - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Escenas ligadas al scroll: cada una lee su avance (0 a 1) y pinta solo transform, opacity y clip-path. */
if (!quieto) {
  const escenas: { avance: () => number; pintar: (p: number) => void; p: number }[] = [];
  const escena = (avance: () => number, pintar: (p: number) => void) => escenas.push({ avance, pintar, p: -1 });

  /* La cuenta: cada paso tiene su tramo; el número grande baja hasta lo que queda y descansa ahí antes del siguiente. */
  const cuenta = $('[data-cuenta]');
  if (cuenta) {
    const fijo = $('.dw-cuenta-fijo', cuenta)!, pasos = $$('[data-queda]', cuenta), total = $('[data-total]', cuenta)!, hoy = $('[data-hoy]', cuenta)!;
    let cabe = false;
    const valores = [+cuenta.dataset.cuenta!, ...pasos.map((el) => +el.dataset.queda!)];
    const pintar = (p: number) => {
      const t = cabe ? tope((p - 0.06) / 0.74) * pasos.length : pasos.length, i = Math.min(pasos.length - 1, Math.floor(t));
      pasos.forEach((el, n) => el.classList.toggle('on', t > n + 0.12));
      // En soles enteros: los céntimos no bailan en una cifra tan grande.
      total.textContent = soles(Math.round((valores[i] + (valores[i + 1] - valores[i]) * suave(t - i, 0.12, 0.72)) / 100) * 100);
      const v = suave(t, pasos.length - 0.4, pasos.length - 0.05);
      total.classList.toggle('on', v > 0);
      fijo.dataset.tono = v > 0 ? 'verde' : 'profundo';
      hoy.style.opacity = `${v}`;
      hoy.style.transform = `translateY(${(1 - v) * 24}px)`;
    };
    // Se fija solo si el texto entra completo en la pantalla: depende del idioma y del tamaño de letra, no solo del ancho.
    const ajustar = () => {
      cuenta.classList.add('pin');
      cabe = fijo.scrollHeight <= fijo.clientHeight;
      cuenta.classList.toggle('pin', cabe);
      if (!cabe) pintar(1);
    };
    ajustar();
    addEventListener('resize', ajustar);
    document.fonts.ready.then(ajustar);
    escena(() => tope(-cuenta.getBoundingClientRect().top / (cuenta.offsetHeight - innerHeight || 1)), pintar);
  }

  /* Funciones: cada captura entra en su momento `s`; justo antes, un punto marca dónde se toca. El teléfono no cabe entero: la cámara sigue al dedo. Entre funciones gira. */
  const uso = $('[data-uso]');
  if (uso) {
    // Las barras del navegador pueden dejar un celular en unos 550 px de alto: el límite tiene que quedar por debajo.
    const cabe = matchMedia('(min-height: 480px)'), apilada = matchMedia('(max-width: 700px), (max-aspect-ratio: 1/1)'), pasos = $$('[data-paso]', uso), equipo = $('[data-uso-tel]', uso)!, dedo = $('[data-dedo]', uso)!;
    const cuadros = $$('[data-cuadro]', uso).map((el) => ({ el, s: +el.dataset.cuadro!, como: el.dataset.entraComo, toque: el.dataset.toque?.split(' ') }));
    const monedas = $$('.dw-pila', uso).flatMap((pila, k) => [...pila.children].reverse().map((el, j, t) => ({ el, s: k + (j / t.length) * 0.75 })));
    const escalones = $$('[data-escalon]', uso), marco = $('.dw-uso-fijo', uso)!, lista = $('.dw-uso-pasos', uso)!, titulo = $('h2', uso)!;
    // Altura de la captura (en %) que la cámara deja al centro en cada momento.
    const claves: number[][] = pasos.flatMap((el, n) => {
      const toques = cuadros.filter((c) => c.toque && Math.floor(c.s) === n), foco = +el.dataset.foco!;
      return [[n, 20], ...toques.flatMap((c) => [[c.s - 0.1, +c.toque![1]], [c.s + 0.02, +c.toque![1]]]), [toques.at(-1)!.s + 0.16, foco], [n + 0.94, foco]];
    });
    const foco = (t: number) => {
      const i = Math.max(1, claves.findIndex(([s]) => t <= s)), [s0, y0] = claves[i - 1], [s1, y1] = claves[i];
      return y0 + (y1 - y0) * suave(t, s0, s1);
    };
    let arriba = 0, abajo = 0, largo = 0;
    const ajustar = () => {
      uso.classList.toggle('pin', cabe.matches);
      arriba = apilada.matches ? titulo.offsetTop + titulo.offsetHeight + 14 : 104;
      abajo = apilada.matches ? lista.offsetTop - 14 : marco.clientHeight - 36;
      largo = equipo.offsetHeight;
    };
    ajustar();
    addEventListener('resize', ajustar);
    document.fonts.ready.then(ajustar);
    const ir = (t: number, behavior: ScrollBehavior = 'instant') => scrollTo({ top: scrollY + uso.getBoundingClientRect().top + (t / 4) * (uso.offsetHeight - innerHeight), behavior });
    escalones.forEach((b, i) => b.addEventListener('click', () => ir(i + 0.05, 'smooth')));
    pasos.forEach((el, i) => el.addEventListener('focusin', () => { if (cabe.matches && !el.classList.contains('on')) requestAnimationFrame(() => ir(i + 0.8)); }));
    escena(() => tope(-uso.getBoundingClientRect().top / (uso.offsetHeight - innerHeight)), (p) => {
      if (!cabe.matches) return;
      const t = p * 4, paso = Math.min(3, Math.floor(t + 0.04));
      pasos.forEach((el, i) => el.classList.toggle('on', i === paso));
      escalones.forEach((el, i) => (i === paso ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current')));
      uso.dataset.tono = pasos[paso].dataset.tonoPaso;
      monedas.forEach((m) => m.el.classList.toggle('on', t >= m.s));
      const ultimo = cuadros.filter((c) => t >= c.s).length - 1;
      cuadros.forEach(({ el, s, como }, i) => {
        const v = como === 'corte' ? 1 : suave(t, s, s + 0.07);
        el.style.visibility = i === ultimo || i === ultimo - 1 ? 'visible' : 'hidden';
        el.style.opacity = como === 'funde' ? `${v}` : '1';
        el.style.transform = como === 'sube' ? `translateY(${(1 - v) * 100}%)` : 'none';
      });
      const sig = cuadros.find((c) => c.toque && t < c.s + 0.04), v = sig ? suave(t, sig.s - 0.1, sig.s - 0.03) * (1 - suave(t, sig.s, sig.s + 0.04)) : 0;
      if (sig) { dedo.style.left = `${sig.toque![0]}%`; dedo.style.top = `${sig.toque![1]}%`; }
      dedo.style.opacity = `${v}`;
      dedo.style.transform = `scale(${1.5 - 0.5 * v})`;
      const n = Math.round(t), giro = n > 0 && n < 4 ? tope(1 - Math.abs(t - n) / 0.16) : 0, g = giro * giro * (3 - 2 * giro);
      const y = Math.min(arriba, Math.max(abajo - largo, (arriba + abajo) / 2 - (foco(t) / 100) * largo)), lado = paso % 2 ? -1 : 1;
      equipo.style.transform = `translateY(${y}px) rotateY(${(n % 2 ? -1 : 1) * 32 * g}deg) rotate(${apilada.matches ? 0 : lado * 3 * (1 - g)}deg) scale(${1 - 0.07 * g})`;
    });
  }

  /* Momento: el teléfono sube enorme, se asienta y la línea entra desde la derecha hasta cortar la pantalla en dos modos. */
  const pista = $('[data-pista]');
  if (pista && tel) {
    const barra = $('[data-barra]')!, alto = matchMedia('(min-height: 480px)');
    const fijar = () => {
      pista.classList.toggle('pin', alto.matches);
      if (!alto.matches) { [tel, barra].forEach((el) => el.removeAttribute('style')); abierto = 1; }
      cortar();
    };
    fijar();
    // Con el teclado, la página baja hasta donde el teléfono ya está en su sitio.
    const mostrar = () => { if (alto.matches && !comparar!.classList.contains('lista')) scrollTo({ top: scrollY + pista.getBoundingClientRect().top + (pista.offsetHeight - innerHeight) * 0.9, behavior: 'instant' }); };
    comparar?.addEventListener('focus', () => requestAnimationFrame(mostrar)); // después del scroll propio del navegador
    comparar?.addEventListener('input', mostrar);
    alto.addEventListener('change', fijar);
    escena(() => tope(-pista.getBoundingClientRect().top / (pista.offsetHeight - innerHeight)), (p) => {
      if (!alto.matches) return;
      tel.style.transform = `translateY(${(1 - suave(p, 0, 0.34)) * innerHeight * 0.5}px) scale(${1 + 0.6 * (1 - suave(p, 0.05, 0.42))})`;
      abierto = suave(p, 0.42, 0.72);
      cortar();
      barra.style.opacity = `${suave(p, 0.42, 0.5)}`;
      comparar!.classList.toggle('lista', p > 0.7);
    });
  }

  const mascota = $('[data-wise]');
  if (mascota) wise(mascota);

  const rueda = $('[data-rueda]');
  if (rueda) {
    const c = [...rueda.children] as HTMLElement[], marco = rueda.parentElement!;
    escena(() => { const r = marco.getBoundingClientRect(); return tope((innerHeight * 0.8 - r.top) / (innerHeight * 0.65)); }, (p) => {
      const i = p * (c.length - 1);
      rueda.style.transform = `translateY(${-i * c[0].offsetHeight}px)`;
      c.forEach((el, n) => el.classList.toggle('on', n === Math.round(i)));
    });
  }

  const firma = $('[data-firma]');
  if (firma) escena(() => { const r = firma.parentElement!.getBoundingClientRect(); return tope((innerHeight - r.top) / r.height); }, (p) => { firma.style.transform = `translateY(${(1 - p) * 55}%)`; });

  // El valor sigue al scroll con un poco de inercia y el bucle se detiene al alcanzarlo.
  // Con la rueda, Lenis ya pone el retraso: aquí se reduce para no sumar dos.
  let vivo = false;
  const cuadro = () => {
    vivo = false;
    const metas = escenas.map((e) => e.avance());
    escenas.forEach((e, i) => {
      const d = metas[i] - e.p;
      if (!d) return;
      e.p = e.p < 0 || Math.abs(d) < 0.0005 ? metas[i] : e.p + d * (lenis?.isScrolling === 'smooth' ? 0.5 : 0.16);
      e.pintar(e.p);
      if (e.p !== metas[i]) vivo = true;
    });
    if (vivo) requestAnimationFrame(cuadro);
  };
  const pedir = () => { if (!vivo) { vivo = true; requestAnimationFrame(cuadro); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { cortar(); escenas.forEach((e) => { e.p = -1; }); pedir(); });
  pedir();
}

/* Clips de sección: se descargan al acercarse y se reproducen una vez al verlos. Si el navegador no los deja correr, queda la imagen final. */
if (!quieto) {
  const chico = matchMedia('(max-width: 900px)').matches;
  $$<HTMLVideoElement>('[data-clip]').forEach((v) => {
    const quitar = () => v.classList.add('fuera');
    // El navegador puede cortar el primer intento (AbortError) mientras carga: se reintenta. Si lo prohíbe, queda la imagen.
    let intentos = 0;
    const correr = () => { v.play().catch((e: Error) => { if (e.name === 'NotAllowedError' || ++intentos > 8) quitar(); else setTimeout(correr, 250); }); };
    v.addEventListener('error', quitar);
    const cerca = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      cerca.disconnect();
      v.src = (chico ? v.dataset.clipM : v.dataset.clip)!;
      v.preload = 'auto';
    }, { rootMargin: '100% 0px' });
    const visto = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      visto.disconnect();
      correr();
    }, { threshold: 0.55 });
    cerca.observe(v);
    visto.observe(v);
  });
}

/* ¿Me alcanza? */
let probarDeNuevo = () => {};
const demo = $<HTMLFormElement>('[data-demo]'), res = $('[data-res]');
if (demo && res) {
  const campo = $<HTMLInputElement>('input', demo)!, error = $('.dw-error', demo)!;
  let espera = 0, ultimo = leerMonto(campo.value);
  const probar = () => {
    const c = leerMonto(campo.value);
    error.textContent = c === null ? error.dataset.texto! : '';
    if (c === null) campo.setAttribute('aria-invalid', 'true'); else campo.removeAttribute('aria-invalid');
    res.classList.toggle('vacio', c === null);
    if (c !== null) ultimo = c;
    if (ultimo === null) return;
    const r = meAlcanza(ultimo, document.documentElement.lang === 'en' ? 'en' : 'es');
    res.dataset.luz = r.luz;
    demo.closest('section')!.dataset.tono = { verde: 'turquesa', ambar: 'ambar', rojo: 'rojo' }[r.luz];
    $$('[data-r]', res).forEach((el) => { el.textContent = r[el.dataset.r as keyof Resultado]; });
  };
  probarDeNuevo = probar;
  campo.addEventListener('input', () => { clearTimeout(espera); espera = window.setTimeout(probar, 350); });
  demo.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(espera); probar(); });
  $$('[data-monto]', demo).forEach((b) => b.addEventListener('click', () => { clearTimeout(espera); campo.value = `${b.dataset.monto}.00`; probar(); }));
}

/* Cambio de idioma sin recargar: se comparan las dos páginas publicadas y en la que está abierta cambia solo lo que difiere.
   El video, el desplazamiento, las preguntas abiertas y el monto quedan como están. Si algo falla, el enlace abre la otra página. */
const paginas = new Map<string, Promise<Document>>();
const traer = (ruta: string) => {
  if (!paginas.has(ruta)) {
    const p = fetch(ruta).then(async (r) => { if (!r.ok) throw new Error(`${r.status}`); return new DOMParser().parseFromString(await r.text(), 'text/html'); });
    p.catch(() => paginas.delete(ruta));
    paginas.set(ruta, p);
  }
  return paginas.get(ruta)!;
};
const hijos = (n: Node) => [...n.childNodes].filter((x) => (x instanceof Text ? x.data.trim() : x.nodeType === 1 && x.nodeName !== 'SCRIPT'));
/** Anota en `cambios` lo que hay que tocar en `vivo` para pasar de `a` a `b`. */
const anotar = (a: Element, b: Element, vivo: Element, cambios: (() => void)[]) => {
  new Set([...a.getAttributeNames(), ...b.getAttributeNames()]).forEach((n) => {
    const v = b.getAttribute(n);
    if (a.getAttribute(n) !== v) cambios.push(() => (v === null ? vivo.removeAttribute(n) : vivo.setAttribute(n, v)));
  });
  if (!a.children.length && !b.children.length) {
    if (a.textContent !== b.textContent) cambios.push(() => { vivo.textContent = b.textContent; });
    return;
  }
  const A = hijos(a), B = hijos(b), V = hijos(vivo);
  if (A.length !== B.length) throw new Error('estructura distinta');
  A.forEach((x, n) => {
    const y = B[n], v = V[n];
    if (x.isEqualNode(y)) return;
    if (x.nodeName !== y.nodeName || x.nodeName !== v?.nodeName) throw new Error('estructura distinta');
    if (x.nodeType === 1) anotar(x as Element, y as Element, v as Element, cambios);
    else cambios.push(() => { v.textContent = y.textContent; });
  });
};
const idiomas = $$<HTMLAnchorElement>('[data-idioma]');
const bloques = principal ? [...principal.children].filter((b) => b.tagName !== 'SCRIPT') : [];
let pedido = 0;
idiomas.forEach((enlace) => {
  // Se trae al acercarse, para que el clic responda al instante.
  ['pointerenter', 'focus', 'touchstart'].forEach((e) => enlace.addEventListener(e, () => idiomas.forEach((a) => traer(a.pathname).catch(() => {})), { once: true, passive: true }));
  enlace.addEventListener('click', async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const este = ++pedido;
    try {
      const nueva = await traer(enlace.pathname), actual = idiomas.find((a) => a.hasAttribute('aria-current'))!;
      if (este !== pedido || actual === enlace) return;
      const vieja = await traer(actual.pathname), cambios: (() => void)[] = [];
      if (este !== pedido) return;
      anotar(vieja.querySelector('.dw')!, nueva.querySelector('.dw')!, raiz, cambios);
      // Los textos miden distinto: se mantiene en su sitio el punto que cruza el 40 % de la pantalla.
      const y = innerHeight * 0.4, bloque = bloques.findLast((b) => b.getBoundingClientRect().top <= y) ?? bloques[0], r = bloque.getBoundingClientRect(), punto = (y - r.top) / r.height;
      cambios.forEach((f) => f());
      document.documentElement.lang = nueva.documentElement.lang;
      document.title = nueva.title;
      document.head.querySelectorAll('meta[name],meta[property]').forEach((m) => {
        const k = m.hasAttribute('name') ? 'name' : 'property', otro = nueva.head.querySelector(`meta[${k}="${m.getAttribute(k)}"]`);
        if (otro) m.setAttribute('content', otro.getAttribute('content')!);
      });
      history.replaceState(history.state, '', enlace.pathname + location.search + location.hash);
      probarDeNuevo();
      dispatchEvent(new Event('resize'));
      const s = bloque.getBoundingClientRect(), d = s.top + punto * s.height - y;
      if (Math.abs(d) >= 1) scrollTo({ top: scrollY + d, behavior: 'instant' });
    } catch { location.href = enlace.href; }
  });
});

<p align="center">
  <a href="https://daily-wise-landing.vercel.app/"><img src="./assets/readme/portada.webp" width="100%" alt="Abrir la landing de DailyWise. Domina gastos. La página de la app que te dice cuánto puedes gastar hoy."></a>
</p>

# Landing de DailyWise

**Mírala en vivo: [Daily Wise](https://daily-wise-landing.vercel.app/)** ([en inglés](https://daily-wise-landing.vercel.app/en/))

Página de presentación de **DailyWise**, una app para controlar gastos que está en desarrollo. Muestra pantallas reales de la app, deja probar “¿Me alcanza?” con datos de ejemplo y permite descargar el APK para Android.

Es un sitio estático hecho con [Astro](https://astro.build), en español e inglés. No usa cookies ni analítica.

## El recorrido

Al bajar por el inicio, un teléfono 3D gira y pasa por siete paradas. Después de Inicio vienen Ingreso, Presupuesto, Gasto, Racha, Meta y Semana.

<p align="center">
  <img src="./assets/readme/recorrido.webp" width="100%" alt="Seis paradas del recorrido, cada una con el teléfono y dos palabras: Llega dinero, Gasto diario, Anota rápido, Racha activa, Meta logro y Semana clara.">
</p>

## El resto de la página

| | |
| :-- | :-- |
| <img src="./assets/readme/funciones.webp" alt="Sección Funciones: la pantalla Rachas de la app, con 12 días seguidos."><br>**Funciones.** La app en uso, paso a paso, mientras bajas. | <img src="./assets/readme/claro-oscuro.webp" alt="Sección Claro y oscuro: una línea divide el teléfono entre los dos modos."><br>**Claro y oscuro.** Una línea que puedes mover compara los dos modos. |
| <img src="./assets/readme/alcanza.webp" alt="Sección ¿Me alcanza?: con S/ 35.00 responde Sí, te alcanza y muestra el efecto en el día, la racha y la meta."><br>**¿Me alcanza?** Escribe un monto y mira qué pasaría. Se calcula en el navegador y no se guarda. | <img src="./assets/readme/perfiles.webp" alt="Sección Ganas y gastas en inglés, con el cálculo de S/ 45.00 para hoy."><br>**Ganas y gastas.** Cálculos de ejemplo según cómo ganas y gastas. Aquí, en inglés. |

## Wise, la llama

Wise cierra la página. Flota, mira hacia el cursor y cambia de gesto cuando señalas los botones de descarga y de GitHub.

<p align="center">
  <img src="./assets/readme/wise.webp" width="100%" alt="Tres gestos de Wise: sigue tu cursor, sonríe con el botón del APK y guiña un ojo con el de GitHub.">
</p>

Si el visitante pidió menos movimiento en su equipo, Wise queda quieta y el recorrido se muestra como tarjetas.

## Empezar

Necesitas [Node.js](https://nodejs.org) 22.23.4 o superior y [pnpm](https://pnpm.io).

```bash
git clone https://github.com/equinox-1092/DailyWise-landing.git
cd DailyWise-landing
pnpm install
pnpm dev
```

Abre <http://localhost:4321/>. La versión en inglés está en <http://localhost:4321/en/>.

| Comando | Qué hace |
| :-- | :-- |
| `pnpm dev` | Inicia el servidor de desarrollo |
| `pnpm build` | Genera el sitio en `dist/` |
| `pnpm preview` | Muestra el sitio ya generado |

## Qué editar

| Quiero cambiar | Archivo |
| :-- | :-- |
| Los textos de la landing | [`es.ts`](src/i18n/es.ts) y [`en.ts`](src/i18n/en.ts) |
| Las respuestas de “¿Me alcanza?” | [`alcanza.ts`](src/i18n/alcanza.ts) |
| Los montos de ejemplo y sus reglas | [`ejemplo.ts`](src/lib/ejemplo.ts) |
| Las paradas del recorrido | [`Hero.astro`](src/components/Hero.astro) |
| El teléfono 3D y sus monedas | [`telefono3d.ts`](src/scripts/telefono3d.ts) |
| La mirada, la flotación y los gestos de Wise | [`wise.ts`](src/scripts/wise.ts) y [`wise-pose.ts`](src/scripts/wise-pose.ts) |
| La pantalla de carga | [`Carga.astro`](src/components/Carga.astro) |
| Las monedas y las olas entre escenas | [`Ahorro.astro`](src/components/Ahorro.astro) y [`ondas.ts`](src/lib/ondas.ts) |
| Los textos legales | [`terminos`](src/pages/terminos.astro), [`privacidad`](src/pages/privacidad.astro), [`terms`](src/pages/en/terms.astro) y [`privacy`](src/pages/en/privacy.astro) |
| El diseño de las páginas legales | [`Legal.astro`](src/components/Legal.astro) |
| Los colores y estilos | [`dw.css`](src/styles/dw.css) y, para el inicio, [`hero.css`](src/styles/hero.css) |

> [!IMPORTANT]
> Las dos versiones de cada página deben tener la misma estructura. Si agregas un párrafo o una sección en un idioma, agrégalo en el otro. Si no coinciden, el selector abre la otra página y se pierde la posición.

## Cómo está organizado

```text
src/
├── components/   Secciones de la página, cabecera y pie
├── i18n/         Textos de cada idioma
├── lib/          Datos de ejemplo, APK, rutas y formas
├── pages/        Español en / e inglés en /en/
├── scripts/      Teléfono 3D, Wise e interacciones
└── styles/       Estilos propios y Tailwind con prefijo tw:
public/
├── DailyWise-*.apk  La app que se descarga desde la página
├── capturas/     Pantallas reales de la app, con datos de ejemplo
├── dw/           Fuentes, ícono e imagen para compartir
├── secciones/    Clip de Privacidad
└── wise/         Imágenes y clips de Wise; -m para teléfono
media/            Escenas y clips originales
assets/readme/    Imágenes de este README
```

- **Portada alternativa:** `/wise` es una prueba en español que los buscadores no indexan. Su lista de espera es una demostración y no guarda correos.
- **Recorrido anterior:** la página ya no usa `ScrollWorld.astro`, `recorrido.ts`, `scroll-world.js`, `public/video/`, `public/world/` ni la carpeta `scripts/` de la raíz.

## Mantenimiento

<details>
<summary><strong>Publicar otra versión del APK</strong></summary>

<br>

1. Borra el `DailyWise-<versión>.apk` que está en `public/`.
2. Copia ahí el nuevo, con su versión en el nombre: `DailyWise-1.13.13.apk`. La página toma de ese nombre el enlace y el texto de la versión.

</details>

<details>
<summary><strong>Actualizar las capturas de la app</strong></summary>

<br>

- El inicio y la comparación de modos usan `inicio-claro.webp` e `inicio-oscuro.webp`, en `public/capturas/`.
- La secuencia de Funciones está en `public/capturas/uso/`. Su orden y los puntos donde se toca la pantalla están en [`Funciones.astro`](src/components/Funciones.astro).
- La parada Ingreso muestra el inicio en modo oscuro. Si agregas `public/capturas/ingreso.webp`, la usa en su lugar.

Las de inicio miden 780 × 1688 px y las de Funciones, 702 × 1520 px.

</details>

<details>
<summary><strong>Actualizar las imágenes de este README</strong></summary>

<br>

La portada, el recorrido y Wise salen de [`assets/readme/fuente.html`](assets/readme/fuente.html), que usa las capturas de `assets/readme/escenas/`. Captura cada `<section>` a 1200 px de ancho y escala 2. Las otras cuatro son capturas directas del sitio.

</details>

---

Yape y Plin son marcas de sus respectivos titulares. DailyWise no está afiliada a ellas.

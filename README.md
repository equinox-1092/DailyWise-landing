<p align="center">
  <img src="./assets/readme/portada.webp" width="100%" alt="DailyWise: ¿Cuánto puedes gastar hoy? La página de la app que te lo dice y premia tus rachas de ahorro.">
</p>

# Landing de DailyWise

Página de presentación de **DailyWise**, una app para controlar gastos que está en desarrollo. Cuenta qué hace la app con un recorrido que avanza con el scroll y deja probar “¿Me alcanza?” con datos de ejemplo.

Es un sitio estático hecho con [Astro](https://astro.build), en español e inglés. No tiene formularios de registro, cookies ni analítica.

## El recorrido

Siete paradas unidas por seis clips. El scroll mueve la cámara de una a otra.

<p align="center">
  <img src="./assets/readme/recorrido.webp" width="100%" alt="Las siete paradas del recorrido: Inicio, Ingreso, Presupuesto, Gasto, Racha, Meta y Semana, cada una con el teléfono y la pantalla de la app.">
</p>

## Después del recorrido

| | |
| :-- | :-- |
| <img src="./assets/readme/cuenta.webp" alt="Sección La cuenta: de S/ 1,120.00 quedan S/ 45.00 para hoy."><br>**La cuenta.** De tu saldo a lo que puedes gastar hoy, paso a paso. | <img src="./assets/readme/funciones.webp" alt="Sección Funciones: la pantalla Rachas de la app con 12 días seguidos."><br>**Funciones.** Capturas reales de la app que cambian con el scroll. |
| <img src="./assets/readme/alcanza.webp" alt="Sección ¿Me alcanza?: con S/ 35.00 responde Sí, te alcanza."><br>**¿Me alcanza?** Demo con las mismas reglas de la app. Se calcula en el navegador. | <img src="./assets/readme/perfiles.webp" alt="Sección Perfiles en inglés: It adapts to how you earn and spend."><br>**Dos idiomas.** El selector cambia los textos sin recargar la página. |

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
| Los textos de la portada, en ambos idiomas | [`src/i18n/es.ts`](src/i18n/es.ts) y [`src/i18n/en.ts`](src/i18n/en.ts) |
| Las respuestas de “¿Me alcanza?” | [`src/i18n/alcanza.ts`](src/i18n/alcanza.ts) |
| Los datos de ejemplo y sus reglas | [`src/lib/ejemplo.ts`](src/lib/ejemplo.ts) |
| Las paradas del inicio: captura, color y orden | [`src/components/Hero.astro`](src/components/Hero.astro). Para la parada Ingreso basta con agregar `public/capturas/ingreso.webp` |
| La animación de carga (al abrir o recargar) | [`src/components/Carga.astro`](src/components/Carga.astro) |
| La forma de las olas del inicio | [`src/lib/ondas.ts`](src/lib/ondas.ts) |
| Los textos de Términos y Privacidad | `src/pages/` (`terminos`, `privacidad`, `en/terms`, `en/privacy`) |
| El diseño de esas páginas | [`src/components/Legal.astro`](src/components/Legal.astro) |
| La mirada, la flotación y los gestos de la llama | [`src/scripts/wise.ts`](src/scripts/wise.ts) y [`wise-pose.ts`](src/scripts/wise-pose.ts) |
| Las pilas de monedas entre secciones | [`src/components/Ahorro.astro`](src/components/Ahorro.astro) |
| El giro del teléfono 3D y las monedas | [`src/scripts/telefono3d.ts`](src/scripts/telefono3d.ts) |
| La portada alternativa con Wise, en `/wise`. Su lista de espera es una demostración y no guarda correos | [`src/pages/wise.astro`](src/pages/wise.astro). Su historia de cuatro pasos, en [`src/components/Historia.astro`](src/components/Historia.astro) |
| Privacidad y términos | [`src/pages/`](src/pages) y [`src/pages/en/`](src/pages/en), un archivo por idioma |
| El APK que se descarga | `app/app-release.apk`, y su versión en [`src/lib/apk.ts`](src/lib/apk.ts) |
| Colores y estilos | [`src/styles/dw.css`](src/styles/dw.css) y, para el inicio, [`src/styles/hero.css`](src/styles/hero.css) |

> [!IMPORTANT]
> Las dos versiones de cada página deben tener la misma estructura. Si agregas un párrafo o una sección en un idioma, agrégalo en el otro. Si no coinciden, el selector abre la otra página y se pierde la posición.

## Cómo está organizado

```text
src/
├── components/   Secciones de la portada, cabecera y pie
├── i18n/         Textos y rutas de cada idioma
├── lib/          Datos de ejemplo, APK y rutas
├── pages/        Rutas: español en / e inglés en /en/
├── scripts/      Teléfono 3D, historia con scroll e interacciones
└── styles/       dw.css y hero.css (dentro de .dw) y Tailwind con prefijo tw:
public/
├── video/        Clips del recorrido anterior; la portada ya no los usa
├── world/        Imágenes del recorrido anterior; las usa este README
├── capturas/     Capturas reales de la app 1.6.2, con datos de ejemplo
├── wise/         Clips de Wise, para el cierre y para /wise; -m para celular
└── secciones/    Videos de Privacidad
app/              APK de Android que se descarga desde la página
media/            Escenas originales, clips en 2K y prompts
scripts/          pantallas.py, que coloca las capturas en el teléfono 3D
```

El recorrido en video anterior (`ScrollWorld.astro`, `recorrido.ts` y [`scroll-world.js`](src/scripts/scroll-world.js)) quedó fuera de la portada. Sus archivos siguen en el repositorio.

## Mantenimiento

<details>
<summary><strong>Actualizar las capturas de la app</strong></summary>

<br>

1. Reemplaza `inicio-claro.webp` e `inicio-oscuro.webp` en `public/capturas/`. La secuencia de Funciones está en `public/capturas/uso/` y su orden, en [`Funciones.astro`](src/components/Funciones.astro).
2. Vuelve a generar las pantallas del teléfono 3D. Necesitas Python con NumPy y Pillow:

```bash
python scripts/pantallas.py
```

El resultado son las capas transparentes `public/world/N-*-app.webp`, `-app-2k.webp` y `-app-m.webp`, con el mismo encuadre que cada escena.

</details>

<details>
<summary><strong>Volver a codificar un clip</strong></summary>

<br>

Los originales en 2K vienen en BT.601 sin etiqueta y con bloques de compresión en las zonas oscuras. [`scripts/video.sh`](scripts/video.sh) corrige las dos cosas. Reemplaza `N` por el número del clip:

```bash
C=media/scroll-world/h3/clips/2k/clip-N.mp4
bash scripts/video.sh $C public/video/clip-N-2k.mp4 2560:1440 25 6
bash scripts/video.sh $C public/video/clip-N.mp4 1920:1080 23 6
bash scripts/video.sh $C public/video/clip-N-m.mp4 1280:720 23 4
```

La versión `-2k` se sirve en pantallas grandes o de alta densidad, `-m` en el celular y la otra en el resto.

</details>

<details>
<summary><strong>Actualizar las imágenes de este README</strong></summary>

<br>

La portada y el recorrido salen de [`assets/readme/fuente.html`](assets/readme/fuente.html), que usa las escenas de `public/`. Captura cada `<section>` a 1200 px de ancho y escala 2. Las otras cuatro son capturas del sitio a 1440 × 900.

</details>

---

Yape y Plin son marcas de sus respectivos titulares. DailyWise no está afiliada a ellas.

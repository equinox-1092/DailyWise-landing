import {
  ACESFilmicToneMapping, AdditiveBlending, CanvasTexture, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PMREMGenerator, Scene, ShaderMaterial, Shape, ShapeGeometry,
  SRGBColorSpace, Texture, TextureLoader, WebGLRenderer,
} from 'three';
import { cortes } from '../lib/historia';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface Pantalla { src?: string; titulo: string }
export interface Telefono { dibujar(p: number, ahora: number): void; medir(): void; cerrar(): void }

const ANCHO = 1, ALTO = 2.13, BORDE = 0.035;
const LADO = ANCHO - BORDE * 2, PANTALLA_ALTO = LADO * (1520 / 702);
const CAMBIO = 450; // ms que tarda en deslizarse una pantalla a la siguiente

/** Avance y grados según cuántos capítulos haya. Una vuelta completa: la espalda pasa rápido una vez, antes del capítulo `espalda`, y cada uno reposa de frente en otro ángulo. */
const GIROS: Record<number, { espalda: number; puntos: number[][] }> = {
  4: { espalda: 2, puntos: [[0, 0], [0.2, 14], [0.27, 28], [0.36, 38], [0.5, 322], [0.72, 332], [0.79, 346], [1, 360]] },
  7: { espalda: 4, puntos: [[0, 0], [0.11, 8], [0.16, 20], [0.26, 22], [0.31, 31], [0.41, 32], [0.46, 38], [0.525, 41], [0.612, 319], [0.7, 324], [0.745, 334], [0.84, 337], [0.89, 349], [1, 360]] },
};
function girar(GIRO: number[][], p: number) {
  const i = Math.max(1, GIRO.findIndex(([x]) => p <= x));
  const [x0, g0] = GIRO[i - 1], [x1, g1] = GIRO[i];
  const t = (p - x0) / (x1 - x0);
  return g0 + (g1 - g0) * t * t * (3 - 2 * t);
}

function redondeado(w: number, h: number, r: number) {
  const x = w / 2, y = h / 2, s = new Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Aviso visible para la captura que falta. Nunca una pantalla inventada. */
function pendiente(titulo: string) {
  const c = document.createElement('canvas');
  c.width = 702; c.height = 1520;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0A3F3B'; g.fillRect(0, 0, 702, 1520);
  g.strokeStyle = '#5EEAD4'; g.lineWidth = 6; g.setLineDash([28, 20]);
  g.beginPath(); g.roundRect(48, 48, 606, 1424, 72); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#F8F9FA';
  g.font = '600 56px Poppins, sans-serif'; g.fillText('Captura pendiente', 351, 740);
  g.font = '400 48px Poppins, sans-serif'; g.fillText(titulo, 351, 820);
  return new CanvasTexture(c);
}

const MONEDAS = [[-0.76, 0.86, -0.4], [0.66, 1.02, -0.3], [0.86, 0.68, -0.6], [-0.84, -0.42, -0.6], [-0.62, -0.94, 0.2], [0.74, -0.72, -0.2],
  // Más lejos y más grandes: solo caben cuando el lienzo es ancho.
  [-1.75, 0.78, -0.6], [1.62, 0.86, -0.9], [-1.35, -0.5, -0.9], [1.4, -0.3, -0.5]];

export async function telefono3d(lienzo: HTMLCanvasElement, pantallas: Pantalla[]): Promise<Telefono> {
  const { espalda, puntos } = GIROS[pantallas.length], CORTES = cortes(pantallas.length);
  const pintor = new WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  pintor.toneMapping = ACESFilmicToneMapping;

  const escena = new Scene(), camara = new PerspectiveCamera(26, 1, 0.1, 30);
  const generador = new PMREMGenerator(pintor), cuarto = new RoomEnvironment();
  const entorno = generador.fromScene(cuarto, 0.04);
  cuarto.dispose(); generador.dispose();
  escena.environment = entorno.texture;
  escena.environmentIntensity = 0.45;

  const contra = new DirectionalLight('#D9FFF8', 3); // detrás: enciende los bordes
  contra.position.set(-1.2, 2.2, -2.6);
  const frente = new DirectionalLight('#FFFFFF', 0.9);
  frente.position.set(1.5, 1.8, 3);
  escena.add(contra, frente);

  const texturas: Texture[] = await Promise.all(pantallas.map(({ src, titulo }) =>
    src ? new TextureLoader().loadAsync(src).catch(() => pendiente(titulo)) : pendiente(titulo)));
  for (const t of texturas) {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, pintor.capabilities.getMaxAnisotropy());
    pintor.initTexture(t); // se suben ahora: así ningún cambio de pantalla traba el scroll
  }

  const cuerpo = new ExtrudeGeometry(redondeado(ANCHO - 0.04, ALTO - 0.04, 0.095), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 5, curveSegments: 20 });
  cuerpo.translate(0, 0, -0.03);
  const metal = new MeshStandardMaterial({ color: '#27514D', metalness: 0.92, roughness: 0.28 });
  const negro = new MeshBasicMaterial({ color: '#020D0C', toneMapped: false });
  const marco = new ShapeGeometry(redondeado(ANCHO - 0.03, ALTO - 0.03, 0.1), 20);
  const vidrio = new ShapeGeometry(redondeado(LADO, PANTALLA_ALTO, 0.08), 20);
  const pos = vidrio.attributes.position, uv = vidrio.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / LADO + 0.5, pos.getY(i) / PANTALLA_ALTO + 0.5);

  const pantalla = new ShaderMaterial({
    uniforms: { a: { value: texturas[0] }, b: { value: texturas[0] }, t: { value: 0 }, lado: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D a, b; uniform float t, lado; varying vec2 v;
      void main(){
        float x = v.x + t * lado;
        vec4 ca = texture2D(a, vec2(x, v.y)), cb = texture2D(b, vec2(x - lado, v.y));
        gl_FragColor = x < 0. || x > 1. ? cb : ca;
        #include <colorspace_fragment>
      }`,
  });
  // Solo suma brillo: el vidrio refleja sin apagar la captura.
  const reflejo = new MeshStandardMaterial({ color: '#000000', roughness: 0.12, envMapIntensity: 0.5, transparent: true, blending: AdditiveBlending, depthWrite: false });

  const camaraModulo = new ExtrudeGeometry(redondeado(0.3, 0.52, 0.12), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 });
  const lente = new CylinderGeometry(0.085, 0.085, 0.03, 32).rotateX(Math.PI / 2);
  const oscuro = new MeshStandardMaterial({ color: '#04110F', metalness: 0.6, roughness: 0.12 });

  const telefono = new Group();
  const poner = (g: ConstructorParameters<typeof Mesh>[0], m: ConstructorParameters<typeof Mesh>[1], x: number, y: number, z: number) => {
    const malla = new Mesh(g, m);
    malla.position.set(x, y, z);
    telefono.add(malla);
    return malla;
  };
  poner(cuerpo, metal, 0, 0, 0);
  poner(marco, negro, 0, 0, 0.0505);
  poner(vidrio, pantalla, 0, 0, 0.052);
  poner(vidrio, reflejo, 0, 0, 0.0535);
  poner(camaraModulo, metal, 0.27, 0.72, -0.07);
  poner(lente, oscuro, 0.27, 0.83, -0.082);
  poner(lente, oscuro, 0.27, 0.61, -0.082);
  escena.add(telefono);

  const moneda = new CylinderGeometry(0.075, 0.075, 0.02, 40), oro = new MeshStandardMaterial({ color: '#F59E0B', metalness: 0.75, roughness: 0.32 });
  const monedas = new InstancedMesh(moneda, oro, MONEDAS.length), molde = new Object3D();
  monedas.frustumCulled = false;
  escena.add(monedas);

  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight, columna = lienzo.parentElement!;
    if (!w || !h) return;
    // En pantallas muy grandes baja un poco la densidad: el lienzo ocupa toda la sección.
    pintor.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(6e6 / (w * h))));
    pintor.setSize(w, h, false);
    monedas.count = w / h > 1.2 ? MONEDAS.length : 6;
    camara.aspect = w / h;
    // El teléfono entero dentro de su columna, con aire para girar. El lienzo sobresale solo para las monedas.
    const vista = Math.max(ALTO / 0.86, (ANCHO / 0.82) * (columna.clientHeight / columna.clientWidth)) * (h / columna.clientHeight);
    camara.position.z = vista / 2 / Math.tan((camara.fov * Math.PI) / 360);
    camara.updateProjectionMatrix();
  }
  medir();

  let actual = -1, desde = 0;
  const u = pantalla.uniforms;
  function mostrar(n: number, deFrente: boolean, ahora: number) {
    if (n !== actual) {
      u.a.value = texturas[deFrente && actual >= 0 ? actual : n];
      u.b.value = texturas[n];
      u.lado.value = n > actual ? 1 : -1;
      desde = deFrente && actual >= 0 ? ahora : -CAMBIO;
      actual = n;
      lienzo.dataset.pantalla = pantallas[n].titulo;
    }
    const x = Math.min(1, Math.max(0, (ahora - desde) / CAMBIO));
    u.t.value = 1 - (1 - x) ** 4;
  }

  return {
    medir,
    dibujar(p, ahora) {
      const g = girar(puntos, p), s = ahora / 1000;
      // De espaldas la pantalla cambia sin que se note; de frente se desliza como en la app.
      const tramo = CORTES.filter((x) => p >= x).length;
      const n = g < 180 ? Math.min(tramo, espalda - 1) : Math.max(tramo, espalda);
      mostrar(n, g < 90 || g > 270, ahora);
      telefono.rotation.set(0.05 + Math.sin(p * Math.PI * 2) * 0.09, (g * Math.PI) / 180, 0);
      telefono.position.y = Math.sin(s * 0.9) * 0.012;
      MONEDAS.forEach(([x, y, z], i) => {
        molde.position.set(x, y + Math.sin(s * 0.7 + i * 1.7) * 0.03 + (p - 0.5) * (0.12 + 0.05 * (i % 3)), z);
        molde.rotation.set(1.1 + i, s * 0.35 + p * 5 + i * 2, 0.4 * i);
        molde.scale.setScalar(i < 6 ? 1 : 1.7);
        molde.updateMatrix();
        monedas.setMatrixAt(i, molde.matrix);
      });
      monedas.instanceMatrix.needsUpdate = true;
      pintor.render(escena, camara);
    },
    cerrar() {
      texturas.forEach((t) => t.dispose());
      [cuerpo, marco, vidrio, camaraModulo, lente, moneda, metal, negro, pantalla, reflejo, oscuro, oro, monedas, entorno].forEach((x) => x.dispose());
      pintor.dispose();
    },
  };
}

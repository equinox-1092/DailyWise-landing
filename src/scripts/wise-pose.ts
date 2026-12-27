import { ABAJO, NIVEL, SILUETA } from '../lib/wise-puntos';

/**
 * Coloca a Wise en la pose exacta deformando un solo cuadro del video: cada parte viaja de donde está a donde toca.
 * Nunca se mezclan dos imágenes, así que no hay cuadros fantasma, y el giro avanza en cada refresco de la pantalla
 * aunque el video tenga 24 cuadros por segundo. Devuelve null si no hay WebGL.
 */
const FPS = 24, MONEDAS = 20; // los puntos desde el 20 son las monedas
const LEJOS = 0.12; // lo más que se estira un cuadro mientras llega el siguiente
const N = NIVEL[0].length / 2, OJOS = [6, 8]; // dónde empiezan los puntos de cada ojo
// Al mirar abajo bajan los ojos (parte del alto de la imagen) y el cuerpo acompaña una fracción del camino hasta ABAJO.
const BAJA_OJOS = 0.08, BAJA_CUERPO = 0.35;
// Bordes de la imagen y teléfono del fondo: no se mueven.
const FIJOS = [0, 0, .25, 0, .5, 0, .75, 0, 1, 0, 0, .5, 1, .5, 0, 1, .25, 1, .5, 1, .75, 1, 1, 1, .69, .18, .69, .45, .69, .7];
const VERTICE = `attribute vec2 p;uniform vec4 m[${N}];uniform vec2 f[${FIJOS.length / 2}];uniform vec2 s[${SILUETA.length / 2}];uniform float asp,ojos;varying vec2 a;
vec2 borde(float y){float q=clamp((y-.44)/.04,0.,${SILUETA.length / 2 - 1}.-.01);int i=int(q);return mix(s[i],s[i+1],fract(q));}
void main(){vec2 d=vec2(0.);float t=0.;
for(int i=0;i<${N};i++){vec2 q=(p-m[i].zw)*vec2(asp,1.);float w=1./(pow(dot(q,q),1.5)+1e-6);d+=w*(m[i].zw-m[i].xy);t+=w;}
for(int i=0;i<${FIJOS.length / 2};i++){vec2 q=(p-f[i])*vec2(asp,1.);t+=1./(pow(dot(q,q),1.5)+1e-6);}
d/=t;
// A la derecha del borde de Wise está el teléfono: ahí la imagen no se deforma, salvo la moneda de delante.
vec2 u=m[0].zw,c=m[2].zw,l=m[7].zw,o=m[11].zw;
float x=p.y<c.y?mix(u.x,c.x,clamp((p.y-u.y)/(c.y-u.y),0.,1.))+.034*(1.-smoothstep(0.,.1,p.y-u.y)):mix(c.x,l.x,clamp((p.y-c.y)/(l.y-c.y),0.,1.));
float fuera=smoothstep(.008,.034,p.x-x)*(1.-smoothstep(.75,.84,p.y))*smoothstep(.05,.075,length((p-o)*vec2(asp,1.)));
d*=(1.-fuera)*smoothstep(u.y-.09,u.y-.02,p.y);
a=p-d;
// Los ojos bajan resbalando por dentro del cuerpo: cada punto conserva su lugar entre los dos bordes, así la silueta no cambia.
vec2 h=borde(a.y);float y=.614+ojos,fuera2=max(h.x-a.x,a.x-h.y)*asp;
float baja=ojos*clamp((a.y-.44)/(y-.51),0.,1.)*clamp((.845-a.y)/(.775-y),0.,1.)*(1.-smoothstep(.004,.034,fuera2));
vec2 g=borde(a.y-baja);
a=vec2(a.x<h.x?a.x+g.x-h.x:a.x>h.y?a.x+g.y-h.y:mix(g.x,g.y,(a.x-h.x)/(h.y-h.x)),a.y-baja);gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
// Los gestos: cada ojo se cierra en arco o se abre más, y aparece rubor debajo. Fuera de esa zona la imagen queda igual.
const ALTO_OJO = '.047', ANCHO_OJO = 0.037;
const COLOR = `precision highp float;varying vec2 a;uniform sampler2D A;uniform vec4 ojo;uniform vec2 ancho;uniform vec4 g;uniform float asp;
float tramo(float v,float s){float b=abs(v);return b>2.?v:sign(v)*(b<s?b/s:1.+(b-s)/(2.-s));}
vec2 gesto(vec2 p,vec2 c,float r,float z){vec2 q=(p-c)*vec2(asp,1.)/vec2(r,${ALTO_OJO});
float h=1.-smoothstep(1.2,2.,abs(q.x)),v=1.-smoothstep(1.2,2.,abs(q.y)),mas=1.+.16*g.z*(1.-z);
float y=tramo(q.y-z*h*v*(.6*q.x*q.x-.35),mix(1.,mix(mas,.3,z),h)),x=tramo(q.x,mix(1.,mas,v));
return c+vec2(x,y)*vec2(r,${ALTO_OJO})/vec2(asp,1.);}
float mejilla(vec2 c,float r){vec2 q=(a-c-vec2(0.,.088))*vec2(asp,1.)/vec2(r,.024);return exp(-dot(q,q));}
void main(){vec2 p=a.x<(ojo.x+ojo.z)*.5?gesto(a,ojo.xy,ancho.x,g.x):gesto(a,ojo.zw,ancho.y,g.y);
vec3 c=texture2D(A,p).rgb;gl_FragColor=vec4(mix(c,vec3(.98,.33,.16),.55*g.w*min(1.,mejilla(ojo.xy,ancho.x)+mejilla(ojo.zw,ancho.y))),1.);}`;

/** Lo que Wise hace además de mirar. Las alturas van en partes del alto de la imagen. */
export interface Vida {
  alza: number; // cuánto flota
  punta: number; // cuánto se inclina la punta hacia la derecha
  monedas: number[];
  gesto: number[]; // cuánto cierra el ojo izquierdo y el derecho, cuánto abre los ojos y cuánto se sonroja (0 a 1)
}

/** Puntos del momento `x` (0 a 1), interpolados entre los nueve medidos. */
const enMomento = (P: number[][], x: number) => {
  const q = Math.min(1, Math.max(0, x)) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), r = q - i;
  return P[i].map((v, j) => (v + (P[i + 1][j] - v) * r) / 1000);
};

export function posador(v: HTMLVideoElement) {
  const fin = v.duration - 0.05; // sin llegar al final exacto, donde algunos navegadores muestran negro
  const lienzo = document.createElement('canvas');
  lienzo.width = v.videoWidth;
  lienzo.height = v.videoHeight;
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, COLOR]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const X = 144, Y = 81, malla: number[] = [];
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) malla.push((i + u) / X, (j + v) / Y);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(malla), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'p'));
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(prog, n), um = u('m'), uo = u('ojos'), uojo = u('ojo'), uancho = u('ancho'), ug = u('g');
  gl.uniform1f(u('asp'), lienzo.width / lienzo.height);
  // El clip móvil es el centro del grande, recortado a 4:3.
  const parte = lienzo.width / lienzo.height / (16 / 9), equis = (x: number) => (x - 0.5) / parte + 0.5;
  gl.uniform2fv(u('s'), SILUETA.map((v) => equis(v / 1000)));
  gl.uniform2fv(u('f'), FIJOS.map((v, i) => (i % 2 || v === 0 || v === 1 ? v : equis(v))));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [n, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, n, w);

  let viva = true, nuevo = true, momento = v.currentTime, enTextura = 0, dibujado = '';
  lienzo.addEventListener('webglcontextlost', () => { viva = false; lienzo.remove(); });
  // El momento real del cuadro que se ve, no el que se pidió: de eso depende que cada parte caiga en su sitio.
  if ('requestVideoFrameCallback' in v) {
    const llega: VideoFrameRequestCallback = (_, d) => { momento = d.mediaTime; nuevo = true; v.requestVideoFrameCallback(llega); };
    v.requestVideoFrameCallback(llega);
  } else (v as HTMLVideoElement).addEventListener('seeked', () => { momento = Math.floor((v as HTMLVideoElement).currentTime * FPS) / FPS; nuevo = true; });

  /** Pide el cuadro del giro `x` (0 = izquierda, 1 = derecha). Al centro del cuadro, para no caer en el vecino por redondeo. */
  function busca(x: number) {
    if (v.seeking) return;
    const t = (Math.floor(x * fin * FPS) + 0.5) / FPS;
    if (Math.abs(v.currentTime - t) > 0.5 / FPS) v.currentTime = t;
  }

  /** Dibuja a Wise mirando a `x`, con la mirada abajo en `k` (0 a 1). */
  function dibuja(x: number, k: number, vida: Vida) {
    const { alza, punta, monedas, gesto } = vida;
    const clave = [x, k, alza, punta, ...monedas, ...gesto].map((n) => n.toFixed(4)).join();
    if (!nuevo && clave === dibujado) return;
    if (nuevo) {
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGB, gl!.RGB, gl!.UNSIGNED_BYTE, v);
      enTextura = momento / fin;
      nuevo = false;
    }
    dibujado = clave;
    const q = Math.min(enTextura + LEJOS, Math.max(enTextura - LEJOS, x));
    const de = enMomento(NIVEL, enTextura), a = enMomento(NIVEL, q), b = enMomento(ABAJO, q);
    const m: number[] = [];
    for (let i = 0; i < N * 2; i += 2) {
      const baja = i >= MONEDAS || OJOS.includes(i) ? 0 : k * BAJA_CUERPO;
      const sube = i < MONEDAS ? alza : monedas[(i - MONEDAS) / 2];
      m.push(equis(de[i]), de[i + 1], equis(a[i] + (b[i] - a[i]) * baja + (i ? 0 : punta)), a[i + 1] + (b[i + 1] - a[i + 1]) * baja - sube);
    }
    gl!.uniform4fv(um, m);
    gl!.uniform1f(uo, k * BAJA_OJOS);
    const [ix, iy, dx, dy] = de.slice(OJOS[0], OJOS[1] + 2);
    // Cerca del borde el ojo se ve de lado: más angosto.
    const ancho = (c: number) => ANCHO_OJO * Math.sqrt(1 - Math.min(0.7, ((c - 0.498) / 0.125) ** 2));
    gl!.uniform4f(uojo, equis(ix), iy, equis(dx), dy);
    gl!.uniform2f(uancho, ancho(ix), ancho(dx));
    gl!.uniform4fv(ug, gesto);
    gl!.drawArrays(gl!.TRIANGLES, 0, malla.length / 2);
  }
  return { lienzo, busca, dibuja, viva: () => viva };
}

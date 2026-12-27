/** Bordes de las olas del hero. Se dibujan una vez, al compilar. */
const redondo = (n: number) => +n.toFixed(2);

/** Curva suave que pasa cerca de cada punto. */
function curva(p: number[][]) {
  let d = '';
  for (let i = 1; i < p.length - 1; i++) d += `Q${redondo(p[i][0])} ${redondo(p[i][1])} ${redondo((p[i][0] + p[i + 1][0]) / 2)} ${redondo((p[i][1] + p[i + 1][1]) / 2)}`;
  return `${d}L${p.at(-1)!.map(redondo).join(' ')}`;
}

/** Borde vertical en una caja de 100 x 100, entre x = 0 y x = 18. `fase` lo hace distinto en cada capa. */
export function ola(fase: number, dx = 0) {
  const p = Array.from({ length: 41 }, (_, i) => {
    const y = i / 40, a = Math.PI * 2;
    return [9 + dx + 4.6 * Math.sin(a * (1.5 * y + fase)) + 2.6 * Math.sin(a * (3.2 * y + fase * 2.3)) + 1.2 * Math.sin(a * (5.1 * y - fase)), y * 100];
  });
  const linea = `M${p[0].map(redondo).join(' ')}${curva(p)}`;
  return { linea, cuerpo: `${linea}H100V0Z` };
}

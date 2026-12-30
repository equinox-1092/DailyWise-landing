import { readdirSync, statSync } from 'node:fs';

/**
 * El APK va en public/ con su versión en el nombre. Vercel lo entrega con el nombre del archivo, por encima del atributo
 * `download`: si pasara por Astro, se descargaría con un código al final. La versión y el peso se leen del archivo.
 */
const archivos = readdirSync('public').filter((f) => /^DailyWise-\d+(\.\d+)*\.apk$/.test(f));
if (archivos.length !== 1) throw new Error(`En public/ debe haber un solo DailyWise-<versión>.apk y hay ${archivos.length}`);
const [nombre] = archivos;
export const APK = { url: `/${nombre}`, version: nombre.slice('DailyWise-'.length, -'.apk'.length), nombre, mb: (statSync(`public/${nombre}`).size / 1e6).toFixed(1) };
export const REPOSITORIO = 'https://github.com/equinox-1092/DailyWise';

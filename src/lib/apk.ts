import { statSync } from 'node:fs';
import url from '../../app/app-release.apk?url';

/** Al reemplazar app/app-release.apk, cambia también la versión. El peso se lee del archivo. */
const version = '1.13.13';
export const APK = { url, version, nombre: `DailyWise-${version}.apk`, mb: (statSync('app/app-release.apk').size / 1e6).toFixed(1) };
export const REPOSITORIO = 'https://github.com/equinox-1092/DailyWise';

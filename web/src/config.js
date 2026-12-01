'use strict';
/* Configuración: variables de entorno, con un lector simple de .env (sin dependencias) */
const fs = require('fs');
const path = require('path');

function cargarEnv(archivo) {
  if (!fs.existsSync(archivo)) return;
  for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || m[1].startsWith('#') || process.env[m[1]] !== undefined) continue;
    let v = m[2];
    if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
    process.env[m[1]] = v;
  }
}
cargarEnv(path.join(__dirname, '..', '.env'));
const e = process.env;

/* Dirección de la Redacción. Se puede cambiar por una difícil de adivinar con REDACCION_RUTA (por ejemplo, sala-de-maquinas). */
const RESERVADAS = ['api', 'assets', 'subidas', 'nota', 'index.html'];
function rutaRedaccion(r) {
  r = String(r || '').trim().replace(/^\/+|\/+$/g, '');
  if (!r) return '/redaccion';
  if (!/^[A-Za-z0-9_-]{3,60}$/.test(r) || RESERVADAS.includes(r.toLowerCase())) {
    console.warn(`[LADO A] REDACCION_RUTA="${r}" no sirve (solo letras, números, - y _). Se usa /redaccion.`);
    return '/redaccion';
  }
  return '/' + r;
}

module.exports = {
  puerto: Number(e.PORT) || 3000,
  urlPublica: (e.PUBLIC_URL || '').replace(/\/+$/, ''),
  dirDatos: path.resolve(path.join(__dirname, '..'), e.DATA_DIR || 'data'),
  secreto: e.SESSION_SECRET || '',
  usuario: e.REDACCION_USUARIO || '',
  clave: e.REDACCION_CLAVE || '',
  rutaRedaccion: rutaRedaccion(e.REDACCION_RUTA),
  meta: {
    version: e.META_GRAPH_VERSION || 'v26.0',
    base: (e.META_GRAPH_BASE || 'https://graph.facebook.com').replace(/\/+$/, ''),
    paginaId: e.FACEBOOK_PAGE_ID || '',
    token: e.FACEBOOK_PAGE_TOKEN || '',
    instagramId: e.INSTAGRAM_USER_ID || '',
  },
  fuentes: {
    dolar: e.DOLAR_API_URL || 'https://dolarapi.com/v1/dolares',
    riesgo: e.RIESGO_PAIS_API_URL || 'https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo',
    clima: e.CLIMA_API_URL || 'https://api.open-meteo.com/v1/forecast',
  },
};

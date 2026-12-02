'use strict';
/* Arma cloudflare/dist/worker.js: el servidor de Cloudflare con los archivos de la web adentro.
   Uso: node scripts/armar-worker.js */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PUBLICO = path.join(RAIZ, 'public');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const TEXTO = new Set(['.html', '.css', '.js', '.txt', '.json', '.svg']);

const archivos = ['index.html', 'redaccion.html'];
(function recorrer(dir) {
  for (const f of fs.readdirSync(path.join(PUBLICO, dir))) {
    const rel = path.posix.join(dir, f);
    if (fs.statSync(path.join(PUBLICO, rel)).isDirectory()) recorrer(rel); else archivos.push(rel);
  }
})('assets');

const ASSETS = {};
for (const rel of archivos) {
  const ext = path.extname(rel).toLowerCase(), buf = fs.readFileSync(path.join(PUBLICO, rel));
  ASSETS[rel] = TEXTO.has(ext) ? { t: TIPOS[ext], s: buf.toString('utf8') } : { t: TIPOS[ext] || 'application/octet-stream', b: buf.toString('base64') };
}
/* Versión de los archivos: cuando cambian, las páginas piden la versión nueva y el navegador no usa la vieja guardada */
const version = require('crypto').createHash('sha1').update(JSON.stringify(ASSETS)).digest('hex').slice(0, 10);
for (const pag of ['index.html', 'redaccion.html']) {
  ASSETS[pag].s = ASSETS[pag].s.replace(/((?:src|href)=")(assets\/[^"?]+)(")/g, (_, a, ruta, c) => `${a}${ruta}?v=${version}${c}`);
}
const plantilla = fs.readFileSync(path.join(RAIZ, 'cloudflare', 'worker.js'), 'utf8');
const salida = plantilla.replace('/*__ASSETS__*/', () => 'const ASSETS = ' + JSON.stringify(ASSETS) + ';');   // con función: los $ del código no se interpretan
fs.mkdirSync(path.join(RAIZ, 'cloudflare', 'dist'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'cloudflare', 'dist', 'worker.js'), salida);
console.log(`Listo: cloudflare/dist/worker.js (${archivos.length} archivos, ${Math.round(salida.length / 1024)} KB)`);

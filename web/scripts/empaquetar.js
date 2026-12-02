'use strict';
/* Arma una versión de un solo archivo (fuentes, scripts y foto de ejemplo adentro).
   Uso: node scripts/empaquetar.js public/redaccion.html ../placas/generador.html [--sin-conexion] */
const fs = require('fs');
const path = require('path');

const [entrada, salida] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const sinConexion = process.argv.includes('--sin-conexion');
if (!entrada || !salida) { console.log('Uso: node scripts/empaquetar.js <entrada.html> <salida.html> [--sin-conexion]'); process.exit(1); }
const base = path.dirname(path.resolve(entrada));
const leer = f => fs.readFileSync(path.join(base, f));
const dataUrl = (f, tipo) => `data:${tipo};base64,${leer(f).toString('base64')}`;

let html = fs.readFileSync(entrada, 'utf8');
html = html.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\n?/g, '');     // un archivo suelto no se instala como app
html = html.replace(/<link rel="stylesheet" href="(assets\/fuentes[a-z-]*\.css)">/g, (_, f) => {
  const css = leer(f).toString().replace(/url\((fuentes\/[^)]+)\)/g, (__, u) => `url(${dataUrl('assets/' + u, 'font/woff2')})`);
  return `<style>${css}</style>`;
});
html = html.replace(/<script src="(assets\/[^"]+\.js)"><\/script>/g, (_, f) => `<script>${leer(f).toString().replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace(/(["'])assets\/(foto-ejemplo\.jpg)\1/g, (_, q, f) => q + dataUrl('assets/' + f, 'image/jpeg') + q);
if (sinConexion) html = html.replace('<html lang="es">', '<html lang="es" data-sin-conexion="1">');
fs.writeFileSync(salida, html);
console.log(`Listo: ${salida} (${Math.round(html.length / 1024)} KB)`);

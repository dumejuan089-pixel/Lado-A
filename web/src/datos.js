'use strict';
/* Notas publicadas e imágenes: archivos JSON y JPG en la carpeta de datos */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = require('./config');

const SUBIDAS = path.join(cfg.dirDatos, 'subidas');
const ARCH = path.join(cfg.dirDatos, 'notas.json');
fs.mkdirSync(SUBIDAS, { recursive: true });

function leerNotas() { try { return JSON.parse(fs.readFileSync(ARCH, 'utf8')); } catch { return []; } }
function guardarNotas(lista) {
  const tmp = ARCH + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(lista.slice(0, 1000), null, 1));
  fs.renameSync(tmp, ARCH);           // escritura atómica
}
function nuevoId() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomBytes(4).toString('hex');
}
/* Guarda una imagen que llega como data URL. Solo JPG o PNG reales, hasta 12 MB. */
function guardarImagen(dataUrl, nombre) {
  const m = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) throw new Error('La imagen no tiene un formato válido.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 12 * 1024 * 1024) throw new Error('La imagen pesa demasiado (máximo 12 MB).');
  const esJpg = buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF;
  const esPng = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
  if (!esJpg && !esPng) throw new Error('El archivo no es una imagen JPG o PNG.');
  const archivo = `${nombre}.${esJpg ? 'jpg' : 'png'}`;
  fs.writeFileSync(path.join(SUBIDAS, archivo), buf);
  return '/subidas/' + archivo;
}
module.exports = { leerNotas, guardarNotas, nuevoId, guardarImagen, SUBIDAS };

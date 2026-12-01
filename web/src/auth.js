'use strict';
/* Usuarios y sesiones de la Redacción: contraseñas con scrypt y cookie firmada (HMAC) */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const cfg = require('./config');

const SECRETO = cfg.secreto || crypto.randomBytes(32).toString('hex');
if (!cfg.secreto) console.warn('[LADO A] Falta SESSION_SECRET: las sesiones se cierran cada vez que se reinicia el servidor.');
const ARCH_USUARIOS = path.join(cfg.dirDatos, 'usuarios.json');
const COOKIE = 'ladoa_sesion';
const DURACION = 12 * 60 * 60 * 1000;   // 12 horas

function hashClave(clave, sal = crypto.randomBytes(16).toString('hex')) {
  return { sal, hash: crypto.scryptSync(String(clave), sal, 64).toString('hex') };
}
function leerUsuarios() {
  try { return JSON.parse(fs.readFileSync(ARCH_USUARIOS, 'utf8')); } catch { return []; }
}
function hayUsuarios() { return leerUsuarios().length > 0 || Boolean(cfg.usuario && cfg.clave); }
function iguales(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
/* Devuelve el nombre del usuario si la clave es correcta, o null */
function verificar(usuario, clave) {
  const nombre = String(usuario || '').trim().toLowerCase();
  const u = leerUsuarios().find(x => x.usuario.toLowerCase() === nombre);
  if (u) {
    const h = crypto.scryptSync(String(clave || ''), u.sal, 64);
    return crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex')) ? u.usuario : null;
  }
  if (cfg.usuario && cfg.clave && nombre === cfg.usuario.toLowerCase() && iguales(clave || '', cfg.clave)) return cfg.usuario;
  return null;
}

function firmar(datos) {
  const p = Buffer.from(JSON.stringify(datos)).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', SECRETO).update(p).digest('base64url');
}
function leerToken(t) {
  if (!t || !t.includes('.')) return null;
  const [p, f] = t.split('.');
  const esperada = crypto.createHmac('sha256', SECRETO).update(p).digest('base64url');
  if (!iguales(f, esperada)) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
}
function leerCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(c => {
    const i = c.indexOf('=');
    if (i > 0) { try { out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); } catch {} }
  });
  return out;
}
function esSeguro(req) { return req.secure || cfg.urlPublica.startsWith('https://'); }
function iniciarSesion(req, res, usuario) {
  const t = firmar({ u: usuario, exp: Date.now() + DURACION });
  res.setHeader('Set-Cookie', `${COOKIE}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DURACION / 1000}${esSeguro(req) ? '; Secure' : ''}`);
}
function cerrarSesion(req, res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${esSeguro(req) ? '; Secure' : ''}`);
}
function usuarioDe(req) { const d = leerToken(leerCookies(req)[COOKIE]); return d ? d.u : null; }

function requiereSesion(req, res, next) {
  const u = usuarioDe(req);
  if (!u) return res.status(401).json({ error: 'Tenés que iniciar sesión.' });
  req.usuario = u;
  next();
}
/* Los pedidos que cambian algo llevan este encabezado: un sitio ajeno no lo puede agregar sin permiso (CSRF) */
function requiereEncabezado(req, res, next) {
  if (req.get('X-LadoA') !== '1') return res.status(403).json({ error: 'Pedido no permitido.' });
  next();
}
/* Límite de intentos de ingreso: 8 cada 15 minutos por IP */
const intentos = new Map();
function limiteIngreso(req, res, next) {
  const ahora = Date.now(), r = intentos.get(req.ip) || { n: 0, desde: ahora };
  if (ahora - r.desde > 15 * 60 * 1000) { r.n = 0; r.desde = ahora; }
  if (r.n >= 8) return res.status(429).json({ error: 'Demasiados intentos. Probá de nuevo en unos minutos.' });
  r.n++; intentos.set(req.ip, r);
  next();
}
function limpiarIntentos(req) { intentos.delete(req.ip); }

module.exports = { hashClave, leerUsuarios, hayUsuarios, verificar, iniciarSesion, cerrarSesion, usuarioDe,
  requiereSesion, requiereEncabezado, limiteIngreso, limpiarIntentos, ARCH_USUARIOS };

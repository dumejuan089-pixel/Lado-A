'use strict';
/* =========================================================================
   LADO A · Servidor
   - Portal de noticias (público) y Redacción (con usuario y contraseña).
   - Publica las placas en Instagram y Facebook con la API Graph de Meta.
   - Dólar, riesgo país y clima en vivo, con caché.
   ========================================================================= */
const express = require('express');
const fs = require('fs');
const path = require('path');
const cfg = require('./src/config');
const auth = require('./src/auth');
const datos = require('./src/datos');
const meta = require('./src/meta');
const mercados = require('./src/mercados');
const clima = require('./src/clima');

const PUBLICO = path.join(__dirname, 'public');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);                         // detrás de un proxy con https (Render, Railway, Nginx...)
app.use(express.json({ limit: '40mb' }));                 // hasta 10 placas por publicación
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  next();
});

/* ---------------------------- archivos ---------------------------- */
app.use('/assets', express.static(path.join(PUBLICO, 'assets'), { maxAge: '1d' }));
app.use('/subidas', express.static(datos.SUBIDAS, { maxAge: '30d', fallthrough: false }));
/* La Redacción no tiene ningún link en la web: se entra escribiendo la dirección (o desde el ícono en el celular).
   La dirección se cambia con REDACCION_RUTA. */
const RUTA = cfg.rutaRedaccion;
app.get(RUTA === '/redaccion' ? ['/redaccion', '/redaccion.html'] : [RUTA], (req, res) => {
  const html = fs.readFileSync(path.join(PUBLICO, 'redaccion.html'), 'utf8')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace('href="redaccion.webmanifest"', `href="${RUTA.slice(1)}.webmanifest"`);
  res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-cache' }).type('html').send(html);
});
app.get(RUTA + '.webmanifest', (req, res) => {          // para instalarla como app en el celular
  res.set({ 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-cache' }).type('application/manifest+json').send(JSON.stringify({
    name: 'Redacción · LADO A', short_name: 'Redacción', start_url: RUTA, display: 'standalone',
    background_color: '#FFFFFF', theme_color: '#FFFFFF', lang: 'es-AR',
    icons: [
      { src: '/assets/icono-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/icono-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/assets/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }));
});
app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(PUBLICO, 'index.html')));

/* Página de una nota: la portada con las etiquetas para compartir (vista previa en WhatsApp, Facebook, X) */
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
app.get('/nota/:id', (req, res) => {
  const n = datos.leerNotas().find(x => x.id === req.params.id && x.web);
  let html = fs.readFileSync(path.join(PUBLICO, 'index.html'), 'utf8');
  if (n) {
    const base = cfg.urlPublica || `${req.protocol}://${req.get('host')}`;
    const og = [
      `<meta property="og:type" content="article">`,
      `<meta property="og:title" content="${esc(n.titulo)}">`,
      `<meta property="og:description" content="${esc(n.bajada || 'LADO A · Noticias de Tierra del Fuego AIAS')}">`,
      `<meta property="og:image" content="${esc(base + (n.placa || n.foto))}">`,
      `<meta property="og:url" content="${esc(base + '/nota/' + n.id)}">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<script>window.NOTA_INICIAL=${JSON.stringify(n.id)};</script>`,
    ].join('\n');
    html = html.replace('<title>LADO A · Noticias</title>', `<title>${esc(n.titulo)} · LADO A</title>\n${og}`);
  }
  html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">');   // las rutas relativas salen desde la raíz
  res.status(n ? 200 : 404).type('html').send(html);
});

/* ---------------------------- API pública ---------------------------- */
/* Contador de lecturas para "Lo más leído": en memoria y se guarda cada 30 segundos */
const ARCH_VISTAS = path.join(cfg.dirDatos, 'vistas.json');
let vistas = {};
try { vistas = JSON.parse(fs.readFileSync(ARCH_VISTAS, 'utf8')); } catch {}
let vistasSinGuardar = false;
const vistoReciente = new Map();
setInterval(() => {
  if (!vistasSinGuardar) return;
  try { fs.writeFileSync(ARCH_VISTAS, JSON.stringify(vistas)); vistasSinGuardar = false; } catch {}
}, 30000).unref();

/* Si la nota no tiene cuerpo, en la web va el copy sin lo que es solo para las redes:
   el título y la bajada repetidos, los hashtags y el "Deslizá" */
const cuerpoDesdeCopy = n => String(n.copy || '').split(/\n{2,}/).map(p => p.trim())
  .filter(p => p && p !== n.titulo && p !== n.bajada && !/^(#[\p{L}\p{N}_]+\s*)+$/u.test(p) && !/^deslizá/i.test(p)).join('\n\n');
const publica = n => ({ id: n.id, creada: n.creada, titulo: n.titulo, bajada: n.bajada, seccion: n.seccion, ciudad: n.ciudad,
  foto: n.foto, placa: n.placa, placas: n.placas || (n.placa ? [n.placa] : []), cuerpo: n.cuerpo || cuerpoDesdeCopy(n), autor: n.firma || 'Redacción LADO A', vistas: vistas[n.id] || 0 });
app.post('/api/notas/:id/vista', auth.requiereEncabezado, (req, res) => {
  const id = String(req.params.id).slice(0, 60), clave = req.ip + '|' + id;
  if (Date.now() - (vistoReciente.get(clave) || 0) > 10 * 60 * 1000 && datos.leerNotas().some(n => n.id === id && n.web)) {
    vistas[id] = (vistas[id] || 0) + 1; vistasSinGuardar = true; vistoReciente.set(clave, Date.now());
    if (vistoReciente.size > 50000) vistoReciente.clear();
  }
  res.json({ ok: true });
});
app.get('/api/banners', (req, res) => {          // banners de publicidad: data/banners.json
  let b = {}; try { b = JSON.parse(require('fs').readFileSync(path.join(cfg.dirDatos, 'banners.json'), 'utf8')); } catch (e) {}
  res.set('Cache-Control', 'public, max-age=300'); res.json(b);
});
app.get('/api/notas', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.json(datos.leerNotas().filter(n => n.web).slice(0, 80).map(publica));
});
app.get('/api/mercados', async (req, res) => {
  try { res.set('Cache-Control', 'public, max-age=30'); res.json(await mercados.obtener()); }
  catch { res.status(503).json({ error: 'No pudimos actualizar las cotizaciones.' }); }
});
app.get('/api/clima', async (req, res) => {
  try { res.set('Cache-Control', 'public, max-age=300'); res.json(await clima.obtener()); }
  catch { res.status(503).json({ error: 'No pudimos actualizar el clima.' }); }
});

/* ---------------------------- Redacción ---------------------------- */
app.get('/api/estado', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ servidor: true, usuario: auth.usuarioDe(req), hayUsuarios: auth.hayUsuarios(), redes: meta.estado() });
});
app.post('/api/login', auth.requiereEncabezado, auth.limiteIngreso, (req, res) => {
  const { usuario, clave } = req.body || {};
  const u = auth.verificar(usuario, clave);
  if (!u) return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
  auth.limpiarIntentos(req);
  auth.iniciarSesion(req, res, u);
  res.json({ ok: true, usuario: u });
});
app.post('/api/logout', auth.requiereEncabezado, (req, res) => { auth.cerrarSesion(req, res); res.json({ ok: true }); });

app.get('/api/publicaciones', auth.requiereSesion, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(datos.leerNotas().slice(0, 60));
});

const limpiarTexto = (t, max) => String(t || '').replace(/\r/g, '').trim().slice(0, max);
const MAX_PLACAS = 10;                              // el máximo de un carrusel de Instagram
app.post('/api/publicar', auth.requiereEncabezado, auth.requiereSesion, async (req, res) => {
  const b = req.body || {};
  const destinos = b.destinos || {};
  const copy = limpiarTexto(b.copy, 2200);
  const titulo = limpiarTexto(b.titulo, 220);
  if (!titulo) return res.status(400).json({ error: 'Falta el título.' });
  if ((copy.match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) return res.status(400).json({ error: 'Instagram acepta hasta 30 hashtags.' });
  if (!destinos.web && !destinos.instagram && !destinos.facebook) return res.status(400).json({ error: 'Elegí al menos un destino.' });
  const redes = meta.estado();
  if ((destinos.instagram || destinos.facebook) && !redes.urlAccesible) {
    return res.status(400).json({ error: 'Para publicar en redes, PUBLIC_URL tiene que ser la dirección pública del sitio con https (ver README).' });
  }

  const imagenes = Array.isArray(b.placas) ? b.placas : [b.placa];   // una placa o un carrusel
  if (!imagenes.length || !imagenes[0]) return res.status(400).json({ error: 'Falta la placa.' });
  if (imagenes.length > MAX_PLACAS) return res.status(400).json({ error: `Una publicación puede tener hasta ${MAX_PLACAS} placas.` });

  const id = datos.nuevoId(), guardadas = [];
  let placas, foto;
  try {
    placas = imagenes.map((img, i) => { const u = datos.guardarImagen(img, imagenes.length > 1 ? `${id}-placa-${i + 1}` : `${id}-placa`); guardadas.push(u); return u; });
    foto = b.foto ? datos.guardarImagen(b.foto, id + '-foto') : placas[0];
  } catch (e) {
    guardadas.forEach(u => { try { fs.unlinkSync(path.join(datos.SUBIDAS, path.basename(u))); } catch {} });
    return res.status(400).json({ error: e.message });
  }

  const nota = {
    id, creada: new Date().toISOString(), autor: req.usuario, titulo,
    bajada: limpiarTexto(b.bajada, 400), seccion: limpiarTexto(b.seccion, 40), ciudad: limpiarTexto(b.ciudad, 40),
    copy, cuerpo: limpiarTexto(b.cuerpo, 20000), plantilla: limpiarTexto(b.plantilla, 20), formato: limpiarTexto(b.formato, 8),
    placa: placas[0], placas, foto, web: Boolean(destinos.web), facebook: null, instagram: null,
  };
  const urlsImagenes = placas.map(p => cfg.urlPublica + p);
  if (destinos.facebook) {
    try { nota.facebook = await meta.publicarFacebook({ urlsImagenes, mensaje: copy }); }
    catch (e) { nota.facebook = { error: e.message }; console.error('[Facebook]', e.message, e.detalle || ''); }
  }
  if (destinos.instagram) {
    try { nota.instagram = await meta.publicarInstagram({ urlsImagenes, copy, historia: nota.formato === '9:16' }); }
    catch (e) { nota.instagram = { error: e.message }; console.error('[Instagram]', e.message, e.detalle || ''); }
  }
  const lista = datos.leerNotas();
  lista.unshift(nota);
  datos.guardarNotas(lista);
  res.json({ ok: true, nota });
});

/* Sacar una nota de la web (no la borra de las redes) */
app.post('/api/notas/:id/ocultar', auth.requiereEncabezado, auth.requiereSesion, (req, res) => {
  const lista = datos.leerNotas(), n = lista.find(x => x.id === req.params.id);
  if (!n) return res.status(404).json({ error: 'No encontramos esa nota.' });
  n.web = false; datos.guardarNotas(lista);
  res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'No existe.' }));
app.use((req, res) => res.status(404).sendFile(path.join(PUBLICO, 'index.html')));
app.use((err, req, res, next) => {             // errores (por ejemplo, un cuerpo demasiado grande)
  console.error('[LADO A]', err.message);
  res.status(err.status || 500).json({ error: err.type === 'entity.too.large' ? 'La imagen pesa demasiado.' : 'Ocurrió un error en el servidor.' });
});

if (require.main === module) {
  app.listen(cfg.puerto, () => {
    const r = meta.estado();
    console.log(`LADO A en http://localhost:${cfg.puerto}  ·  Redacción: ${RUTA}  (no tiene links en la web: guardala en favoritos)`);
    console.log(`  Datos: ${cfg.dirDatos}`);
    console.log(`  Usuarios: ${auth.hayUsuarios() ? 'listo' : 'FALTA crear uno (npm run crear-usuario o REDACCION_USUARIO/REDACCION_CLAVE)'}`);
    console.log(`  Facebook: ${r.facebook ? 'conectado' : 'sin conectar'}  ·  Instagram: ${r.instagram ? 'conectado' : 'sin conectar'}`);
    if ((r.facebook || r.instagram) && !r.urlAccesible) console.log('  Atención: PUBLIC_URL tiene que ser pública y con https para publicar en redes.');
  });
}
module.exports = app;

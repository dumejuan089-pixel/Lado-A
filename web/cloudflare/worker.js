/* =========================================================================
   LADO A · Servidor en Cloudflare Workers
   La misma página que server.js (portada, Redacción, notas, publicación en
   Instagram y Facebook), pero corriendo en Cloudflare:
   - Las notas y las imágenes se guardan en Workers KV (binding DATOS).
   - Los archivos de la web van adentro del Worker (los agrega
     scripts/armar-worker.js en ASSETS).
   Variables: PUBLIC_URL, REDACCION_RUTA, META_GRAPH_VERSION.
   Secretos: SESSION_SECRET, REDACCION_USUARIO, REDACCION_CLAVE (más usuarios
   en KV, clave 'usuarios', con contraseña en PBKDF2),
   FACEBOOK_PAGE_ID, FACEBOOK_PAGE_TOKEN, INSTAGRAM_USER_ID.
   ========================================================================= */
/*__ASSETS__*/

const COOKIE = 'ladoa_sesion';
const DURACION = 12 * 60 * 60;          // 12 horas, en segundos
const MAX_PLACAS = 10;
const enc = new TextEncoder();

/* ---------------------------- utilidades ---------------------------- */
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...extra } });
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const limpiarTexto = (t, max) => String(t || '').replace(/\r/g, '').trim().slice(0, max);
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const desdeB64url = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
function bytesDe(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
const cacheAssets = new Map();
function asset(ruta) {
  const a = ASSETS[ruta]; if (!a) return null;
  if (!cacheAssets.has(ruta)) cacheAssets.set(ruta, a.s != null ? a.s : bytesDe(a.b));
  return { tipo: a.t, cuerpo: cacheAssets.get(ruta) };
}
function iguales(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
const seguridad = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' };
const rutaRedaccion = env => {
  const r = String(env.REDACCION_RUTA || '').trim().replace(/^\/+|\/+$/g, '');
  return /^[A-Za-z0-9_-]{3,60}$/.test(r) && !['api', 'assets', 'subidas', 'nota'].includes(r.toLowerCase()) ? '/' + r : '/redaccion';
};
const urlPublica = (env, req) => String(env.PUBLIC_URL || (req ? new URL(req.url).origin : '')).replace(/\/+$/, '');

/* ---------------------------- sesiones ---------------------------- */
async function clave(env) {
  return crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET || 'falta-SESSION_SECRET'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
async function firmar(env, datos) {
  const p = b64url(enc.encode(JSON.stringify(datos)));
  return p + '.' + b64url(await crypto.subtle.sign('HMAC', await clave(env), enc.encode(p)));
}
async function usuarioDe(req, env) {
  const c = (req.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='));
  if (!c) return null;
  const t = decodeURIComponent(c.slice(COOKIE.length + 1)), [p, f] = t.split('.');
  if (!p || !f) return null;
  const esperada = b64url(await crypto.subtle.sign('HMAC', await clave(env), enc.encode(p)));
  if (!iguales(f, esperada)) return null;
  try { const d = JSON.parse(desdeB64url(p)); return d.exp > Date.now() ? d.u : null; } catch { return null; }
}
/* Usuarios extra de la Redacción, en KV (clave 'usuarios'): [{ usuario, sal, hash, iter }]
   La contraseña se guarda como PBKDF2-SHA256, nunca en texto. */
async function hashPbkdf2(claveTexto, salHex, iter) {
  const sal = new Uint8Array(salHex.match(/../g).map(h => parseInt(h, 16)));
  const k = await crypto.subtle.importKey('raw', enc.encode(String(claveTexto)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iter }, k, 256);
  return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function verificarUsuario(env, usuario, claveTexto) {
  const nombre = String(usuario || '').trim().toLowerCase();
  if (!nombre) return null;
  if (env.REDACCION_USUARIO && env.REDACCION_CLAVE && nombre === String(env.REDACCION_USUARIO).toLowerCase() && iguales(claveTexto || '', env.REDACCION_CLAVE)) return env.REDACCION_USUARIO;
  const lista = (await env.DATOS.get('usuarios', 'json')) || [];
  const u = lista.find(x => String(x.usuario).toLowerCase() === nombre);
  if (!u || !u.sal || !u.hash) return null;
  return iguales(await hashPbkdf2(claveTexto || '', u.sal, u.iter || 100000), u.hash) ? u.usuario : null;
}
const cookie = (valor, maxAge) => `${COOKIE}=${valor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/* ---------------------------- datos (KV) ---------------------------- */
async function leerNotas(env) { return (await env.DATOS.get('notas', 'json')) || []; }
async function guardarNotas(env, lista) { await env.DATOS.put('notas', JSON.stringify(lista.slice(0, 1000))); }
function nuevoId() {
  const r = crypto.getRandomValues(new Uint8Array(4));
  return new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + [...r].map(x => x.toString(16).padStart(2, '0')).join('');
}
/* Guarda una imagen (archivo del formulario): solo JPG o PNG reales, hasta 12 MB */
async function guardarImagen(env, archivo, nombre) {
  if (!archivo || typeof archivo.arrayBuffer !== 'function') throw new Error('Falta la imagen.');
  const buf = await archivo.arrayBuffer(), u = new Uint8Array(buf);
  if (buf.byteLength > 12 * 1024 * 1024) throw new Error('La imagen pesa demasiado (máximo 12 MB).');
  const esJpg = u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF;
  const esPng = u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47;
  if (!esJpg && !esPng) throw new Error('El archivo no es una imagen JPG o PNG.');
  const nombreArch = `${nombre}.${esJpg ? 'jpg' : 'png'}`;
  await env.DATOS.put('img:' + nombreArch, buf, { metadata: { tipo: esJpg ? 'image/jpeg' : 'image/png' } });
  return '/subidas/' + nombreArch;
}
const cuerpoDesdeCopy = n => String(n.copy || '').split(/\n{2,}/).map(p => p.trim())
  .filter(p => p && p !== n.titulo && p !== n.bajada && !/^(#[\p{L}\p{N}_]+\s*)+$/u.test(p) && !/^deslizá/i.test(p)).join('\n\n');
const publica = n => ({ id: n.id, creada: n.creada, titulo: n.titulo, bajada: n.bajada, seccion: n.seccion, ciudad: n.ciudad,
  foto: n.foto, foco: n.foco || null, video: n.video || null, placa: n.placa, placas: n.placas || (n.placa ? [n.placa] : []), formato: n.formato || '4:5', cuerpo: n.cuerpo || cuerpoDesdeCopy(n), autor: n.firma || 'Redacción LADO A', vistas: 0 });

/* ---------------------------- Meta (Instagram y Facebook) ---------------------------- */
function estadoMeta(env, req) {
  const conToken = Boolean(env.FACEBOOK_PAGE_TOKEN), url = urlPublica(env, req);
  return { facebook: conToken && Boolean(env.FACEBOOK_PAGE_ID), instagram: (conToken || Boolean(env.INSTAGRAM_TOKEN)) && Boolean(env.INSTAGRAM_USER_ID),
    urlPublica: url, urlAccesible: /^https:\/\//.test(url) && !/localhost|127\.0\.0\.1/.test(url) };
}
function traducir(err, status) {
  if (!err) return `Meta respondió con un error (${status}).`;
  const c = err.code;
  if (c === 190) return 'El token de Meta venció o no es válido. Generá uno nuevo.';
  if (c === 10 || c === 200 || c === 3) return 'A la app de Meta le falta un permiso: ' + err.message;
  if (c === 4 || c === 17 || c === 32 || c === 613) return 'Meta frenó la publicación por el límite de uso. Probá de nuevo en un rato.';
  if (c === 9004 || /download|fetch|image url|media url/i.test(err.message || '')) return 'Instagram no pudo descargar la imagen. Revisá que el dominio esté activo y con https.';
  return err.error_user_msg || err.message || 'Error de Meta.';
}
/* Instagram se puede conectar solo (API de Instagram con inicio de sesión de Instagram: INSTAGRAM_TOKEN)
   o a través de la página de Facebook (FACEBOOK_PAGE_TOKEN). El token de Instagram se renueva solo cada semana. */
async function tokenInstagram(env) { return (await env.DATOS.get('ig_token')) || env.INSTAGRAM_TOKEN || ''; }
function meta(env, igToken) {
  const v = env.META_GRAPH_VERSION || 'v26.0', soloIg = Boolean(igToken);
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  async function llamar(metodo, ruta, params = {}, red = 'ig') {
    /* Token de Instagram Login (empieza con IG) → graph.instagram.com; token del inicio de sesión unificado o de la página (EAA…) → graph.facebook.com */
    const deIg = soloIg && red === 'ig', hostIg = /^IG/.test(igToken) ? (env.META_IG_BASE || 'https://graph.instagram.com') : (env.META_FB_BASE || 'https://graph.facebook.com');
    const base = `${deIg ? hostIg : (env.META_FB_BASE || 'https://graph.facebook.com')}/${v}/`;
    const cuerpo = new URLSearchParams({ ...params, access_token: deIg ? igToken : env.FACEBOOK_PAGE_TOKEN });
    const r = metodo === 'GET' ? await fetch(`${base}${ruta}?${cuerpo}`) : await fetch(base + ruta, { method: 'POST', body: cuerpo });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(traducir(j.error, r.status));
    return j;
  }
  async function esperar(id) {
    for (let i = 0; i < 20; i++) {
      const s = await llamar('GET', id, { fields: 'status_code' });
      if (s.status_code === 'FINISHED') return;
      if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar el archivo.');
      await pausa(i < 3 ? 1000 : 2500);
    }
  }
  /* Los videos tardan más en procesarse: hasta 4 minutos */
  async function esperarVideo(id) {
    for (let i = 0; i < 80; i++) {
      const s = await llamar('GET', id, { fields: 'status_code' });
      if (s.status_code === 'FINISHED') return;
      if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar el video.');
      await pausa(3000);
    }
    throw new Error('Instagram sigue procesando el video. Probá de nuevo en unos minutos.');
  }
  const enlace = async id => { try { return (await llamar('GET', id, { fields: 'permalink' })).permalink || ''; } catch { return ''; } };
  const ig = env.INSTAGRAM_USER_ID, pagina = env.FACEBOOK_PAGE_ID;
  const contenedor = async p => { const c = await llamar('POST', `${ig}/media`, p); await esperar(c.id); return c.id; };
  const publicar = async creation_id => (await llamar('POST', `${ig}/media_publish`, { creation_id })).id;
  return {
    async facebook(urls, mensaje, video) {
      if (video) { const j = await llamar('POST', `${pagina}/videos`, { file_url: video, description: mensaje || '' }, 'fb'); return { id: j.id, url: `https://www.facebook.com/${pagina}/videos/${j.id}`, video: true }; }
      if (urls.length === 1) { const j = await llamar('POST', `${pagina}/photos`, { url: urls[0], message: mensaje || '' }, 'fb'); const id = j.post_id || j.id; return { id, url: `https://www.facebook.com/${id}` }; }
      const fotos = [];
      for (const url of urls) fotos.push((await llamar('POST', `${pagina}/photos`, { url, published: 'false' }, 'fb')).id);
      const params = { message: mensaje || '' };
      fotos.forEach((id, i) => { params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id }); });
      const j = await llamar('POST', `${pagina}/feed`, params, 'fb');
      return { id: j.id, url: `https://www.facebook.com/${j.id}`, fotos: fotos.length };
    },
    async reel(video_url, copy, cover_url) {
      const p = { media_type: 'REELS', video_url, caption: copy || '', share_to_feed: 'true' };
      if (cover_url) p.cover_url = cover_url;
      const c = await llamar('POST', `${ig}/media`, p); await esperarVideo(c.id);
      const id = await publicar(c.id); return { id, url: await enlace(id), video: true };
    },
    async instagram(urls, copy, historia) {
      if (historia) {
        const ids = [];
        for (const image_url of urls) {
          try { ids.push(await publicar(await contenedor({ image_url, media_type: 'STORIES' }))); }
          catch (e) { if (ids.length) e.message = `Se publicaron ${ids.length} de ${urls.length} historias. ${e.message}`; throw e; }
        }
        return { id: ids[ids.length - 1], ids, url: await enlace(ids[ids.length - 1]), historias: ids.length };
      }
      if (urls.length === 1) { const id = await publicar(await contenedor({ image_url: urls[0], caption: copy || '' })); return { id, url: await enlace(id) }; }
      const hijos = [];
      for (const image_url of urls) hijos.push((await llamar('POST', `${ig}/media`, { image_url, is_carousel_item: 'true' })).id);
      for (const h of hijos) await esperar(h);
      const id = await publicar(await contenedor({ media_type: 'CAROUSEL', children: hijos.join(','), caption: copy || '' }));
      return { id, url: await enlace(id), fotos: hijos.length };
    },
  };
}

/* ---------------------------- páginas ---------------------------- */
/* Sitio cerrado (variable SITIO_CERRADO = "si"): el público ve esto; quien inició sesión en la Redacción ve la página completa */
const sitioCerrado = env => /^(si|sí|1|true)$/i.test(String(env.SITIO_CERRADO || '').trim());
const PROXIMAMENTE = `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LADO A · Noticias de Tierra del Fuego AIAS</title><meta name="robots" content="noindex">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23141414'/%3E%3Ccircle cx='50' cy='50' r='42' fill='%23FF9A00'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/assets/fuentes.css"><link rel="stylesheet" href="/assets/fuentes-texto.css">
<style>html,body{margin:0;height:100%;background:#fff;color:#141414}body{display:grid;place-items:center;padding:24px;box-sizing:border-box;text-align:center;font-family:Inter,system-ui,sans-serif}
.l{display:flex;align-items:center;justify-content:center;gap:14px;font:700 clamp(44px,11vw,84px)/1 "Courier Prime","Courier New",monospace;letter-spacing:-.02em}
.a{width:1.05em;height:1.05em;border-radius:50%;background:#FF9A00;box-shadow:0 0 0 .07em #141414;display:grid;place-items:center;color:#fff;font-size:.8em;padding-top:.04em;box-sizing:border-box}
p{margin:22px 0 0;color:#6B665E;font-size:16px}.p{margin-top:30px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#B26B00;font-weight:600}
a{color:#141414}</style></head><body><main><div class="l" aria-label="LADO A">LADO <span class="a">A</span></div>
<p>Noticias de Tierra del Fuego AIAS</p><p class="p">Muy pronto</p>
<p>Mientras tanto, seguinos en Instagram: <a href="https://www.instagram.com/ladoa.tdf/">@ladoa.tdf</a></p></main></body></html>`;
const proximamente = () => new Response(PROXIMAMENTE, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'X-Robots-Tag': 'noindex', ...seguridad } });

function pagina(nombre, status = 200, cambiar = h => h, extra = {}) {
  const a = asset(nombre);
  return new Response(cambiar(a.cuerpo), { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...seguridad, ...extra } });
}
const conBase = h => h.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">');

async function nota(req, env, id) {
  const n = (await leerNotas(env)).find(x => x.id === id && x.web);
  return pagina('index.html', n ? 200 : 404, h => {
    if (n) {
      const base = urlPublica(env, req);
      const og = [`<meta property="og:type" content="article">`, `<meta property="og:title" content="${esc(n.titulo)}">`,
        `<meta property="og:description" content="${esc(n.bajada || 'LADO A · Noticias de Tierra del Fuego AIAS')}">`,
        `<meta property="og:image" content="${esc(base + (n.placa || n.foto))}">`, `<meta property="og:url" content="${esc(base + '/nota/' + n.id)}">`,
        `<meta name="twitter:card" content="summary_large_image">`, `<script>window.NOTA_INICIAL=${JSON.stringify(n.id)};</script>`].join('\n');
      h = h.replace('<title>LADO A · Noticias</title>', `<title>${esc(n.titulo)} · LADO A</title>\n${og}`);
    }
    return conBase(h);
  });
}

/* ---------------------------- API ---------------------------- */
const MAX_COPY_IG = 2200;               // límite de Instagram y Facebook para el texto de la publicación
const MAX_COPY = 20000, MAX_CUERPO = 60000;   // en la web el texto puede ser mucho más largo
/* En Facebook va solo la portada (varias fotos juntas arman un collage que recorta las placas)
   y el link a la nota completa en la web, antes de los hashtags. */
function copyFacebook(copy, link) {
  const partes = String(copy || '').trimEnd().split(/\n{2,}/), renglon = `📲 Nota completa: ${link}`;
  const ultima = (partes[partes.length - 1] || '').trim();
  if (partes.length > 1 && /^(#[\p{L}\p{N}_]+\s*)+$/u.test(ultima)) partes.splice(partes.length - 1, 0, renglon);
  else partes.push(renglon);
  return partes.filter(p => p.trim()).join('\n\n');
}
/* Manda una nota ya guardada a Instagram y Facebook. Devuelve la nota con los resultados. */
async function difundir(env, req, n, destinos) {
  const redes = estadoMeta(env, req), copy = n.copy || '';
  const urls = (n.placas || [n.placa]).filter(Boolean).map(p => redes.urlPublica + p), M = meta(env, await tokenInstagram(env));
  const largo = copy.length > MAX_COPY_IG ? `El texto tiene ${copy.length} caracteres y Instagram y Facebook aceptan hasta ${MAX_COPY_IG}. Acortá el copy (el texto completo puede ir en la web).` : '';
  if (destinos.facebook) { try { if (largo) throw new Error(largo); n.facebook = await M.facebook(urls.slice(0, 1), copyFacebook(copy, `${redes.urlPublica}/nota/${n.id}`), n.video ? redes.urlPublica + n.video : ''); } catch (e) { n.facebook = { error: e.message }; } }
  if (destinos.instagram) {
    try { if (largo) throw new Error(largo); n.instagram = n.video ? await M.reel(redes.urlPublica + n.video, copy, urls[0]) : await M.instagram(urls, copy, n.formato === '9:16'); }
    catch (e) { n.instagram = { error: e.message }; }
  }
  return n;
}
/* Fecha programada válida: entre 2 minutos y 60 días desde ahora */
function fechaProgramada(v) {
  if (!v) return null;
  const t = Date.parse(v);
  if (!Number.isFinite(t)) throw new Error('La fecha programada no es válida.');
  if (t < Date.now() + 2 * 60 * 1000) throw new Error('La hora programada tiene que ser al menos 2 minutos después de ahora.');
  if (t > Date.now() + 60 * 24 * 60 * 60 * 1000) throw new Error('Se puede programar hasta 60 días adelante.');
  return new Date(t).toISOString();
}

async function publicarNota(req, env, usuario) {
  let b, archivos = [], foto = null;
  const tipo = req.headers.get('content-type') || '';
  if (!tipo.includes('multipart/form-data')) return json({ error: 'Actualizá la Redacción (recargá la página) y probá de nuevo.' }, 400);
  const fd = await req.formData();
  try { b = JSON.parse(fd.get('datos') || '{}'); } catch { return json({ error: 'Datos inválidos.' }, 400); }
  archivos = fd.getAll('placa'); foto = fd.get('foto');
  const destinos = b.destinos || {}, copy = limpiarTexto(b.copy, MAX_COPY), titulo = limpiarTexto(b.titulo, 300);
  if (!titulo) return json({ error: 'Falta el título.' }, 400);
  if ((copy.match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) return json({ error: 'Instagram acepta hasta 30 hashtags.' }, 400);
  const guardada = Boolean(b.guardar);   // «Guardar publicación»: queda hecha en Publicadas, sin salir a ningún lado
  if (!guardada && !destinos.web && !destinos.instagram && !destinos.facebook) return json({ error: 'Elegí al menos un destino.' }, 400);
  if (!guardada && (destinos.instagram || destinos.facebook) && copy.length > MAX_COPY_IG) return json({ error: `El copy tiene ${copy.length} caracteres y Instagram y Facebook aceptan hasta ${MAX_COPY_IG}. Acortalo y poné el texto largo en «Texto completo para la web».` }, 400);
  if (!archivos.length) return json({ error: 'Falta la placa.' }, 400);
  if (archivos.length > MAX_PLACAS) return json({ error: `Una publicación puede tener hasta ${MAX_PLACAS} placas.` }, 400);
  let programada;
  try { programada = guardada ? null : fechaProgramada(b.programada); } catch (e) { return json({ error: e.message }, 400); }
  const redes = estadoMeta(env, req);
  if (!guardada && (destinos.instagram || destinos.facebook) && !redes.urlAccesible) return json({ error: 'Para publicar en redes, el sitio tiene que estar en una dirección pública con https.' }, 400);
  const id = nuevoId();
  let placas, fotoUrl;
  try {
    placas = [];
    for (let i = 0; i < archivos.length; i++) placas.push(await guardarImagen(env, archivos[i], archivos.length > 1 ? `${id}-placa-${i + 1}` : `${id}-placa`));
    fotoUrl = foto && typeof foto !== 'string' ? await guardarImagen(env, foto, id + '-foto') : placas[0];
  } catch (e) { return json({ error: e.message }, 400); }
  let n = { id, creada: programada || new Date().toISOString(), autor: usuario, titulo, bajada: limpiarTexto(b.bajada, 600), seccion: limpiarTexto(b.seccion, 40),
    ciudad: limpiarTexto(b.ciudad, 40), copy, cuerpo: limpiarTexto(b.cuerpo, MAX_CUERPO), plantilla: limpiarTexto(b.plantilla, 20), formato: limpiarTexto(b.formato, 8),
    placa: placas[0], placas, foto: fotoUrl, web: Boolean(destinos.web), facebook: null, instagram: null };
  if (guardada) { n.web = false; n.borrador = { cuando: n.creada, por: usuario }; }
  else if (programada) {                // queda guardada y sale sola a la hora elegida
    n.web = false;
    n.programada = { cuando: programada, web: Boolean(destinos.web), instagram: Boolean(destinos.instagram), facebook: Boolean(destinos.facebook) };
  } else n = await difundir(env, req, n, destinos);
  const lista = await leerNotas(env); lista.unshift(n); await guardarNotas(env, lista);
  return json({ ok: true, nota: n });
}
async function editarNota(req, env, id, usuario) {
  if (!(req.headers.get('content-type') || '').includes('multipart/form-data')) return json({ error: 'Actualizá la Redacción (recargá la página) y probá de nuevo.' }, 400);
  const fd = await req.formData(); let b;
  try { b = JSON.parse(fd.get('datos') || '{}'); } catch { return json({ error: 'Datos inválidos.' }, 400); }
  const titulo = limpiarTexto(b.titulo, 300);
  if (!titulo) return json({ error: 'Falta el título.' }, 400);
  const foto = fd.get('foto');
  let fotoUrl = null;
  if (foto && typeof foto !== 'string') {
    try { fotoUrl = await guardarImagen(env, foto, `${id}-foto-${Date.now().toString(36)}`); } catch (e) { return json({ error: e.message }, 400); }
  }
  const lista = await leerNotas(env), n = lista.find(x => x.id === id);
  if (!n) return json({ error: 'No encontramos esa nota.' }, 404);
  Object.assign(n, { titulo, bajada: limpiarTexto(b.bajada, 600), seccion: limpiarTexto(b.seccion, 40) || n.seccion, ciudad: limpiarTexto(b.ciudad, 40), cuerpo: limpiarTexto(b.cuerpo, MAX_CUERPO) });
  /* El texto para Instagram se puede cambiar mientras la nota no salió en Instagram */
  if (typeof b.copy === 'string' && (!n.instagram || n.instagram.error)) {
    const copy = limpiarTexto(b.copy, MAX_COPY);
    if (copy.length > MAX_COPY_IG) return json({ error: `El texto para Instagram tiene ${copy.length} caracteres y acepta hasta ${MAX_COPY_IG}.` }, 400);
    if ((copy.match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) return json({ error: 'Instagram acepta hasta 30 hashtags.' }, 400);
    n.copy = copy;
  }
  if (fotoUrl) { n.foto = fotoUrl; n.foco = null; }
  n.editada = { cuando: new Date().toISOString(), por: usuario };
  await guardarNotas(env, lista);
  return json({ ok: true, nota: n });
}
/* Publica una nota programada (la llama el cron o el botón «Publicar ahora») */
async function salirProgramada(env, req, n) {
  const p = n.programada; delete n.programada;
  n.creada = new Date().toISOString();
  if (p.web) n.web = true;
  return difundir(env, req, n, p);
}
/* Cada 5 minutos: publica las notas programadas cuya hora ya llegó.
   Primero las marca como «saliendo» y guarda, para que otra corrida no las publique dos veces. */
async function revisarProgramadas(env) {
  let lista = await leerNotas(env);
  const ahora = Date.now(), toca = lista.filter(n => n.programada && !n.programada.saliendo && Date.parse(n.programada.cuando) <= ahora);
  if (!toca.length) return;
  const marca = Date.now();
  toca.forEach(n => { n.programada.saliendo = marca; });
  await guardarNotas(env, lista);
  for (const n of toca) await salirProgramada(env, null, n);
  /* Se vuelve a leer la lista para no pisar cambios hechos mientras tanto, y se ponen arriba las que salieron */
  lista = await leerNotas(env);
  const ids = new Set(toca.map(n => n.id));
  lista = toca.concat(lista.filter(n => !ids.has(n.id)));
  await guardarNotas(env, lista);
}
/* Notas ya publicadas con Instagram programado: salen a su hora, sin cambiar de lugar en la web */
async function revisarRedesProgramadas(env) {
  let lista = await leerNotas(env);
  const ahora = Date.now(), toca = lista.filter(n => n.programadaRedes && !n.programadaRedes.saliendo && Date.parse(n.programadaRedes.cuando) <= ahora);
  if (!toca.length) return;
  const marca = Date.now();
  toca.forEach(n => { n.programadaRedes.saliendo = marca; });
  await guardarNotas(env, lista);
  const hechas = new Map();
  for (const n of toca) { const p = n.programadaRedes; delete n.programadaRedes; await difundir(env, null, n, { instagram: Boolean(p.instagram), facebook: Boolean(p.facebook) }); hechas.set(n.id, n); }
  /* Se vuelve a leer para no pisar cambios hechos mientras tanto; solo se actualizan esas notas */
  lista = (await leerNotas(env)).map(x => {
    const h = hechas.get(x.id); if (!h) return x;
    const y = { ...x, instagram: h.instagram, facebook: h.facebook }; delete y.programadaRedes; return y;
  });
  await guardarNotas(env, lista);
}

async function api(req, env, ruta) {
  const metodo = req.method, usuario = await usuarioDe(req, env);
  const cambio = metodo !== 'GET' && metodo !== 'HEAD';
  if (cambio && req.headers.get('X-LadoA') !== '1') return json({ error: 'Pedido no permitido.' }, 403);
  if (ruta === '/api/notas' && metodo === 'GET') return json(sitioCerrado(env) && !usuario ? [] : (await leerNotas(env)).filter(n => n.web).slice(0, 80).map(publica), 200, { 'cache-control': 'no-cache' });
  if (ruta === '/api/banners' && metodo === 'GET') return json((await env.DATOS.get('banners', 'json')) || {}, 200, { 'cache-control': 'public, max-age=300' });
  if (ruta === '/api/estado') return json({ servidor: true, multipart: true, usuario, hayUsuarios: Boolean(env.REDACCION_USUARIO && env.REDACCION_CLAVE), redes: estadoMeta(env, req) }, 200, { 'cache-control': 'no-store' });
  if (/^\/api\/notas\/[^/]+\/vista$/.test(ruta) && metodo === 'POST') return json({ ok: true });
  if (ruta === '/api/login' && metodo === 'POST') {
    const ip = req.headers.get('cf-connecting-ip') || 'x', k = 'intentos:' + ip;
    const n = Number(await env.DATOS.get(k)) || 0;
    if (n >= 8) return json({ error: 'Demasiados intentos. Probá de nuevo en 15 minutos.' }, 429);
    let b = {}; try { b = await req.json(); } catch {}
    const ok = await verificarUsuario(env, b.usuario, b.clave);
    if (!ok) { await env.DATOS.put(k, String(n + 1), { expirationTtl: 900 }); return json({ error: 'Usuario o contraseña incorrectos.' }, 401); }
    const t = await firmar(env, { u: ok, exp: Date.now() + DURACION * 1000 });
    return json({ ok: true, usuario: ok }, 200, { 'set-cookie': cookie(t, DURACION) });
  }
  if (ruta === '/api/logout' && metodo === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  if (!usuario) return json({ error: 'Tenés que iniciar sesión.' }, 401);
  if (ruta === '/api/publicaciones' && metodo === 'GET') return json((await leerNotas(env)).filter((n, i) => i < 100 || n.borrador || n.programada).map(n => ({ ...n, cuerpoWeb: n.cuerpo || cuerpoDesdeCopy(n) })), 200, { 'cache-control': 'no-store' });
  /* Editar una nota en la web (en Instagram y Facebook no se puede cambiar lo publicado) */
  const me = ruta.match(/^\/api\/notas\/([^/]+)\/editar$/);
  if (me && metodo === 'POST') return editarNota(req, env, decodeURIComponent(me[1]), usuario);
  if (ruta === '/api/publicar' && metodo === 'POST') return publicarNota(req, env, usuario);
  /* Publicar en Instagram una nota que ya está cargada (placas y copy guardados) */
  /* Notas programadas: publicar ya o cancelar (vuelve a borrador fuera de la web) */
  const mp = ruta.match(/^\/api\/notas\/([^/]+)\/(ya|cancelar)$/);
  if (mp && metodo === 'POST') {
    let lista = await leerNotas(env); const n = lista.find(x => x.id === decodeURIComponent(mp[1]));
    if (!n || !n.programada) return json({ error: 'Esa nota no está programada.' }, 404);
    if (mp[2] === 'cancelar') {
      if (n.programada.saliendo) return json({ error: 'Ya se está publicando.' }, 409);
      if (n.programada.deGuardada) { n.borrador = { cuando: n.creada, por: usuario }; delete n.programada; }   // vuelve a «Guardadas»
      else lista = lista.filter(x => x !== n);
      await guardarNotas(env, lista); return json({ ok: true });
    }
    await salirProgramada(env, req, n);
    lista = [n].concat(lista.filter(x => x !== n)); await guardarNotas(env, lista);
    return json({ ok: true, nota: n });
  }
  /* Publicaciones guardadas: publicarlas (ahora o programadas) o borrarlas */
  const mg = ruta.match(/^\/api\/notas\/([^/]+)\/(publicar-guardada|borrar-guardada)$/);
  if (mg && metodo === 'POST') {
    let lista = await leerNotas(env); const n = lista.find(x => x.id === decodeURIComponent(mg[1]));
    if (!n || !n.borrador) return json({ error: 'Esa publicación ya no está guardada. Recargá la lista.' }, 404);
    if (mg[2] === 'borrar-guardada') { lista = lista.filter(x => x !== n); await guardarNotas(env, lista); return json({ ok: true }); }
    let b = {}; try { b = await req.json(); } catch {}
    const d = b.destinos || {}, destinos = { web: Boolean(d.web), instagram: Boolean(d.instagram), facebook: Boolean(d.facebook) };
    if (!destinos.web && !destinos.instagram && !destinos.facebook) return json({ error: 'Elegí al menos un destino.' }, 400);
    if (destinos.instagram || destinos.facebook) {
      const redes = estadoMeta(env, req);
      if (destinos.instagram && !redes.instagram) return json({ error: 'Instagram no está conectado.' }, 400);
      if (destinos.facebook && !redes.facebook) return json({ error: 'Facebook no está conectado.' }, 400);
      if (!redes.urlAccesible) return json({ error: 'Para publicar en redes, el sitio tiene que estar en una dirección pública con https.' }, 400);
      if ((n.copy || '').length > MAX_COPY_IG) return json({ error: `El texto tiene ${(n.copy || '').length} caracteres y Instagram y Facebook aceptan hasta ${MAX_COPY_IG}. Acortalo con «Editar».` }, 400);
    }
    let cuando; try { cuando = fechaProgramada(b.cuando); } catch (e) { return json({ error: e.message }, 400); }
    delete n.borrador;
    if (cuando) {                       // pasa a programada; si se cancela, vuelve a guardada
      n.creada = cuando; n.programada = { cuando, ...destinos, deGuardada: true };
      await guardarNotas(env, lista); return json({ ok: true, nota: n });
    }
    n.creada = new Date().toISOString(); if (destinos.web) n.web = true;
    await difundir(env, req, n, destinos);
    /* se vuelve a leer para no pisar cambios hechos mientras se publicaba, y la nota queda arriba */
    lista = await leerNotas(env); lista = [n].concat(lista.filter(x => x.id !== n.id)); await guardarNotas(env, lista);
    return json({ ok: true, nota: n });
  }
  /* Programar Instagram para una nota que ya está en la web (o cancelar esa programación) */
  const mr = ruta.match(/^\/api\/notas\/([^/]+)\/(programar-ig|cancelar-ig)$/);
  if (mr && metodo === 'POST') {
    const lista = await leerNotas(env), n = lista.find(x => x.id === decodeURIComponent(mr[1]));
    if (!n) return json({ error: 'No encontramos esa nota.' }, 404);
    if (mr[2] === 'cancelar-ig') {
      if (!n.programadaRedes) return json({ error: 'Esa nota no tiene Instagram programado.' }, 404);
      if (n.programadaRedes.saliendo) return json({ error: 'Ya se está publicando.' }, 409);
      delete n.programadaRedes; await guardarNotas(env, lista); return json({ ok: true });
    }
    if (n.programada) return json({ error: 'Esta nota todavía está programada. Elegí Instagram al programarla.' }, 400);
    if (n.instagram && !n.instagram.error) return json({ error: 'Esta nota ya está publicada en Instagram.' }, 400);
    const redes = estadoMeta(env, req);
    if (!redes.instagram) return json({ error: 'Instagram no está conectado.' }, 400);
    if (!redes.urlAccesible) return json({ error: 'Para publicar en redes, el sitio tiene que estar en una dirección pública con https.' }, 400);
    if ((n.copy || '').length > MAX_COPY_IG) return json({ error: `El texto tiene ${(n.copy || '').length} caracteres y Instagram acepta hasta ${MAX_COPY_IG}.` }, 400);
    let b, cuando; try { b = await req.json(); cuando = fechaProgramada(b.cuando); } catch (e) { return json({ error: e.message || 'Pedido no válido.' }, 400); }
    if (!cuando) return json({ error: 'Elegí el día y la hora.' }, 400);
    n.programadaRedes = { cuando, instagram: true, por: usuario };
    await guardarNotas(env, lista);
    return json({ ok: true, nota: n });
  }
  const mi = ruta.match(/^\/api\/notas\/([^/]+)\/instagram$/);
  if (mi && metodo === 'POST') {
    const lista = await leerNotas(env), n = lista.find(x => x.id === decodeURIComponent(mi[1]));
    if (!n) return json({ error: 'No encontramos esa nota.' }, 404);
    if (n.instagram && !n.instagram.error) return json({ error: 'Esta nota ya está publicada en Instagram.' }, 400);
    const redes = estadoMeta(env, req);
    if (!redes.instagram) return json({ error: 'Instagram no está conectado.' }, 400);
    if (!redes.urlAccesible) return json({ error: 'Para publicar en redes, el sitio tiene que estar en una dirección pública con https.' }, 400);
    if (n.programadaRedes && n.programadaRedes.saliendo) return json({ error: 'Ya se está publicando.' }, 409);
    delete n.programadaRedes;           // si estaba programada para más tarde, sale ahora
    delete n.borrador;                  // si estaba guardada, ya no
    await difundir(env, req, n, { instagram: true });
    await guardarNotas(env, lista);
    return n.instagram.error ? json({ error: n.instagram.error }, 502) : json({ ok: true, instagram: n.instagram });
  }
  /* Mandar a Facebook una nota que ya está publicada (en la web o en Instagram) */
  const mf = ruta.match(/^\/api\/notas\/([^/]+)\/facebook$/);
  if (mf && metodo === 'POST') {
    const lista = await leerNotas(env), n = lista.find(x => x.id === decodeURIComponent(mf[1]));
    if (!n) return json({ error: 'No encontramos esa nota.' }, 404);
    if (n.borrador || n.programada) return json({ error: 'Esta nota todavía no está publicada. Publicala primero.' }, 400);
    if (n.facebook && !n.facebook.error) return json({ error: 'Esta nota ya está publicada en Facebook.' }, 400);
    const redes = estadoMeta(env, req);
    if (!redes.facebook) return json({ error: 'Facebook no está conectado.' }, 400);
    if (!redes.urlAccesible) return json({ error: 'Para publicar en redes, el sitio tiene que estar en una dirección pública con https.' }, 400);
    await difundir(env, req, n, { facebook: true });
    /* se vuelve a leer para no pisar cambios hechos mientras se publicaba (sin mover la nota de lugar) */
    const nueva = await leerNotas(env), x = nueva.find(y => y.id === n.id);
    if (x) { x.facebook = n.facebook; await guardarNotas(env, nueva); }
    return n.facebook.error ? json({ error: n.facebook.error }, 502) : json({ ok: true, facebook: n.facebook });
  }
  const m = ruta.match(/^\/api\/notas\/([^/]+)\/ocultar$/);
  if (m && metodo === 'POST') {
    const lista = await leerNotas(env), n = lista.find(x => x.id === decodeURIComponent(m[1]));
    if (!n) return json({ error: 'No encontramos esa nota.' }, 404);
    n.web = false; await guardarNotas(env, lista); return json({ ok: true });
  }
  return json({ error: 'No existe.' }, 404);
}

/* ---------------------------- router ---------------------------- */
/* Cada semana renueva el token de Instagram (dura 60 días) y lo guarda en KV */
async function renovarInstagram(env) {
  const t = await tokenInstagram(env);
  if (!/^IG/.test(t)) return;          // solo los tokens de Instagram Login vencen; los del usuario del sistema no
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(t)}`);
  const j = await r.json().catch(() => ({}));
  if (j.access_token) await env.DATOS.put('ig_token', j.access_token);
}

export default {
  async scheduled(evento, env, ctx) {
    /* Dos crons: cada 5 minutos (programadas) y uno semanal (renovar el token de Instagram) */
    if (evento.cron === '17 9 * * 1') ctx.waitUntil(renovarInstagram(env));
    else ctx.waitUntil(revisarProgramadas(env).then(() => revisarRedesProgramadas(env)));
  },
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.hostname.startsWith('www.')) { u.hostname = u.hostname.slice(4); return Response.redirect(u.toString(), 301); }
    const ruta = decodeURIComponent(u.pathname), RUTA = rutaRedaccion(env);
    try {
      if (ruta.startsWith('/api/')) return await api(req, env, ruta);
      if (ruta.startsWith('/subidas/')) {
        const { value, metadata } = await env.DATOS.getWithMetadata('img:' + ruta.slice(9), 'arrayBuffer');
        if (!value) return new Response('No existe.', { status: 404 });
        const cab = { 'content-type': (metadata && metadata.tipo) || 'image/jpeg', 'cache-control': 'public, max-age=2592000', 'accept-ranges': 'bytes', ...seguridad };
        /* Los videos se piden por partes (Range): Safari y el iPhone lo necesitan para reproducir */
        const rango = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/), total = value.byteLength;
        if (rango && (rango[1] || rango[2])) {
          let ini = rango[1] ? Number(rango[1]) : total - Number(rango[2]), fin = rango[1] && rango[2] ? Number(rango[2]) : total - 1;
          ini = Math.max(0, ini); fin = Math.min(fin, total - 1);
          if (ini > fin) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${total}` } });
          return new Response(value.slice(ini, fin + 1), { status: 206, headers: { ...cab, 'content-range': `bytes ${ini}-${fin}/${total}`, 'content-length': String(fin - ini + 1) } });
        }
        return new Response(value, { headers: cab });
      }
      if (ruta.startsWith('/assets/')) {
        const a = asset(ruta.slice(1));
        if (!a) return new Response('No existe.', { status: 404 });
        return new Response(a.cuerpo, { headers: { 'content-type': a.tipo, 'cache-control': 'public, max-age=86400', ...seguridad } });
      }
      if (ruta === RUTA || (RUTA === '/redaccion' && ruta === '/redaccion.html')) {
        return pagina('redaccion.html', 200, h => conBase(h).replace('href="redaccion.webmanifest"', `href="${RUTA.slice(1)}.webmanifest"`), { 'X-Robots-Tag': 'noindex, nofollow' });
      }
      if (ruta === RUTA + '.webmanifest') return json({ name: 'Redacción · LADO A', short_name: 'Redacción', start_url: RUTA, display: 'standalone', background_color: '#FFFFFF', theme_color: '#FFFFFF', lang: 'es-AR',
        icons: [{ src: '/assets/icono-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icono-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
        200, { 'content-type': 'application/manifest+json', 'X-Robots-Tag': 'noindex' });
      if (sitioCerrado(env) && !(await usuarioDe(req, env))) return proximamente();
      const mn = ruta.match(/^\/nota\/([^/]+)$/);
      if (mn) return await nota(req, env, mn[1]);
      if (ruta === '/' || ruta === '/index.html') return pagina('index.html');
      return pagina('index.html', 404, conBase);
    } catch (e) {
      return json({ error: 'Ocurrió un error en el servidor.' }, 500);
    }
  },
};

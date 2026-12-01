'use strict';
/* Publicación en Facebook (página) e Instagram (cuenta profesional) con la API Graph de Meta */
const cfg = require('./config');

function estado() {
  const conToken = Boolean(cfg.meta.token);
  return {
    facebook: conToken && Boolean(cfg.meta.paginaId),
    instagram: conToken && Boolean(cfg.meta.instagramId),
    urlPublica: cfg.urlPublica,
    urlAccesible: /^https:\/\//.test(cfg.urlPublica) && !/localhost|127\.0\.0\.1/.test(cfg.urlPublica),
  };
}

function traducir(err, status) {
  if (!err) return `Meta respondió con un error (${status}).`;
  const c = err.code;
  if (c === 190) return 'El token de Meta venció o no es válido. Generá uno nuevo (ver README).';
  if (c === 10 || c === 200 || c === 3) return 'A la app de Meta le falta un permiso: ' + err.message;
  if (c === 4 || c === 17 || c === 32 || c === 613) return 'Meta frenó la publicación por el límite de uso. Probá de nuevo en un rato.';
  if (c === 9004 || /download|fetch|image url|media url/i.test(err.message || '')) {
    return 'Instagram no pudo descargar la imagen. Revisá que PUBLIC_URL sea una dirección pública con https.';
  }
  return err.error_user_msg || err.message || 'Error de Meta.';
}

async function llamar(metodo, ruta, params = {}) {
  const url = `${cfg.meta.base}/${cfg.meta.version}/${ruta}`;
  const cuerpo = new URLSearchParams({ ...params, access_token: cfg.meta.token });
  const r = metodo === 'GET'
    ? await fetch(`${url}?${cuerpo}`, { signal: AbortSignal.timeout(30000) })
    : await fetch(url, { method: 'POST', body: cuerpo, signal: AbortSignal.timeout(60000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) {
    const e = new Error(traducir(j.error, r.status));
    e.detalle = j.error || null;
    throw e;
  }
  return j;
}
const pausa = ms => new Promise(r => setTimeout(r, ms));

/* Foto con texto en la página de Facebook */
async function publicarFacebook({ urlImagen, mensaje }) {
  if (!estado().facebook) throw new Error('Facebook no está conectado (faltan FACEBOOK_PAGE_ID y FACEBOOK_PAGE_TOKEN).');
  const j = await llamar('POST', `${cfg.meta.paginaId}/photos`, { url: urlImagen, message: mensaje || '' });
  const id = j.post_id || j.id;
  return { id, url: `https://www.facebook.com/${id}` };
}

/* Instagram: crea el contenedor, espera a que Meta procese la imagen y publica.
   historia = true publica en historias (formato 9:16). La imagen tiene que ser JPG. */
async function publicarInstagram({ urlImagen, copy, historia }) {
  if (!estado().instagram) throw new Error('Instagram no está conectado (faltan INSTAGRAM_USER_ID y FACEBOOK_PAGE_TOKEN).');
  const p = { image_url: urlImagen };
  if (historia) p.media_type = 'STORIES'; else p.caption = copy || '';
  const contenedor = await llamar('POST', `${cfg.meta.instagramId}/media`, p);
  for (let i = 0; i < 20; i++) {
    const s = await llamar('GET', contenedor.id, { fields: 'status_code' });
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar la imagen.');
    await pausa(i < 3 ? 1000 : 2500);
  }
  const pub = await llamar('POST', `${cfg.meta.instagramId}/media_publish`, { creation_id: contenedor.id });
  let url = '';
  try { url = (await llamar('GET', pub.id, { fields: 'permalink' })).permalink || ''; } catch {}
  return { id: pub.id, url };
}

module.exports = { estado, publicarFacebook, publicarInstagram };

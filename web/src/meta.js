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

/* Facebook: una foto con texto en la página. Con varias fotos, se suben sin publicar
   y después salen juntas en una sola publicación (attached_media). */
async function publicarFacebook({ urlsImagenes, mensaje }) {
  if (!estado().facebook) throw new Error('Facebook no está conectado (faltan FACEBOOK_PAGE_ID y FACEBOOK_PAGE_TOKEN).');
  const pagina = cfg.meta.paginaId;
  if (urlsImagenes.length === 1) {
    const j = await llamar('POST', `${pagina}/photos`, { url: urlsImagenes[0], message: mensaje || '' });
    const id = j.post_id || j.id;
    return { id, url: `https://www.facebook.com/${id}` };
  }
  const fotos = [];
  for (const url of urlsImagenes) fotos.push((await llamar('POST', `${pagina}/photos`, { url, published: 'false' })).id);
  const params = { message: mensaje || '' };
  fotos.forEach((id, i) => { params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id }); });
  const j = await llamar('POST', `${pagina}/feed`, params);
  return { id: j.id, url: `https://www.facebook.com/${j.id}`, fotos: fotos.length };
}

/* Instagram procesa cada imagen antes de publicarla: hay que esperar a que el contenedor diga FINISHED */
async function esperar(contenedor) {
  for (let i = 0; i < 20; i++) {
    const s = await llamar('GET', contenedor, { fields: 'status_code' });
    if (s.status_code === 'FINISHED') return;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar la imagen.');
    await pausa(i < 3 ? 1000 : 2500);
  }
}
async function enlace(id) {
  try { return (await llamar('GET', id, { fields: 'permalink' })).permalink || ''; } catch { return ''; }
}
async function contenedorListo(params) {
  const c = await llamar('POST', `${cfg.meta.instagramId}/media`, params);
  await esperar(c.id);
  return c.id;
}
const publicar = async creation_id => (await llamar('POST', `${cfg.meta.instagramId}/media_publish`, { creation_id })).id;

/* Instagram: una foto, un carrusel (hasta 10) o historias (formato 9:16: una historia por página).
   Las imágenes tienen que ser JPG y estar en una dirección pública con https. */
async function publicarInstagram({ urlsImagenes, copy, historia }) {
  if (!estado().instagram) throw new Error('Instagram no está conectado (faltan INSTAGRAM_USER_ID y FACEBOOK_PAGE_TOKEN).');
  if (historia) {
    const ids = [];
    for (const image_url of urlsImagenes) {
      try { ids.push(await publicar(await contenedorListo({ image_url, media_type: 'STORIES' }))); }
      catch (e) {
        if (ids.length) e.message = `Se publicaron ${ids.length} de ${urlsImagenes.length} historias. ${e.message}`;
        throw e;
      }
    }
    return { id: ids[ids.length - 1], ids, url: await enlace(ids[ids.length - 1]), historias: ids.length };
  }
  if (urlsImagenes.length === 1) {
    const id = await publicar(await contenedorListo({ image_url: urlsImagenes[0], caption: copy || '' }));
    return { id, url: await enlace(id) };
  }
  const hijos = [];
  for (const image_url of urlsImagenes) hijos.push((await llamar('POST', `${cfg.meta.instagramId}/media`, { image_url, is_carousel_item: 'true' })).id);
  for (const h of hijos) await esperar(h);
  const id = await publicar(await contenedorListo({ media_type: 'CAROUSEL', children: hijos.join(','), caption: copy || '' }));
  return { id, url: await enlace(id), fotos: hijos.length };
}

module.exports = { estado, publicarFacebook, publicarInstagram };

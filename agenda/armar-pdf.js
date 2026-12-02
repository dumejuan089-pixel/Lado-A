'use strict';
/* =========================================================================
   LADO A · Agenda diaria en PDF
   Arma el PDF de la agenda (hoy, mañana y los próximos días) a partir de
   un archivo JSON, con la letra y la marca de LADO A.

   Uso:  node agenda/armar-pdf.js <datos.json> <salida.pdf>
   Necesita Playwright con Chromium (require('playwright')).
   El formato del JSON está en agenda/README.md y hay un ejemplo en
   agenda/ejemplo.json.
   ========================================================================= */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..');
const ASSETS = path.join(RAIZ, 'web', 'public', 'assets');
const url = f => pathToFileURL(path.join(ASSETS, f)).href;

const ESTADOS = {
  confirmado: { txt: 'Confirmado', ayuda: 'convocatoria o calendario oficial' },
  previsto: { txt: 'Previsto', ayuda: 'anunciado, puede cambiar' },
  a_confirmar: { txt: 'A confirmar', ayuda: 'sin confirmación oficial' },
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fechaLarga(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  const t = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d).replace(',', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/* Revisa el JSON antes de armar nada: mejor un error claro que un PDF con huecos */
function validar(D) {
  const errores = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(D.fecha || '')) errores.push('"fecha" tiene que ser AAAA-MM-DD');
  if (!Array.isArray(D.secciones) || !D.secciones.length) errores.push('faltan "secciones"');
  (D.secciones || []).forEach((s, i) => {
    if (!s.titulo) errores.push(`sección ${i + 1}: falta "titulo"`);
    (s.items || []).forEach((it, j) => {
      const donde = `sección "${s.titulo}", hecho ${j + 1}`;
      if (!it.titulo) errores.push(`${donde}: falta "titulo"`);
      if (it.estado ? !ESTADOS[it.estado] : !Array.isArray(it.puntos)) errores.push(`${donde}: "estado" tiene que ser confirmado, previsto o a_confirmar (solo los temas con "puntos" pueden ir sin estado)`);
      if (it.puntos && (!Array.isArray(it.puntos) || !it.puntos.length)) errores.push(`${donde}: "puntos" tiene que ser una lista`);
      if (!Array.isArray(it.fuentes) || !it.fuentes.length) errores.push(`${donde}: falta al menos una fuente`);
      (it.fuentes || []).forEach(f => { if (!/^https?:\/\//.test(f.url || '')) errores.push(`${donde}: fuente sin link válido`); });
    });
  });
  if (errores.length) throw new Error('El JSON de la agenda tiene problemas:\n- ' + errores.join('\n- '));
}

function html(D) {
  const items = it => `
    <div class="item">
      <div class="cuando">${it.dia ? `<b class="dia">${esc(it.dia)}</b>` : ''}${it.hora ? `<b class="hora">${esc(it.hora)}</b>` : ''}<span class="nivel">${esc(it.nivel || '')}</span></div>
      <div class="que">
        <h3>${esc(it.titulo)}</h3>
        ${it.detalle ? `<p>${esc(it.detalle)}</p>` : ''}
        ${it.puntos ? `<ul class="puntos">${it.puntos.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        <div class="meta">${it.estado ? `<span class="estado ${esc(it.estado)}"><i></i>${ESTADOS[it.estado].txt}</span>` : ''}
          <span class="fuentes">Fuente: ${it.fuentes.map(f => `<a href="${esc(f.url)}">${esc(f.nombre || new URL(f.url).hostname.replace(/^www\./, ''))}</a>`).join(' · ')}</span></div>
      </div>
    </div>`;
  /* El título de cada sección viaja pegado a su primer hecho: nunca queda solo al pie de una página */
  const secciones = D.secciones.filter(s => (s.items || []).length).map(s => `
    <section>
      <div class="arranque"><h2><span>${esc(s.titulo)}</span>${s.subtitulo ? `<small>${esc(s.subtitulo)}</small>` : ''}</h2>${items(s.items[0])}</div>
      ${s.items.slice(1).map(items).join('')}
    </section>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Agenda LADO A · ${esc(D.fecha)}</title>
<style>
@font-face{font-family:'Courier Prime';font-weight:400;src:url(${url('fuentes/courier-prime-400.woff2')}) format('woff2')}
@font-face{font-family:'Courier Prime';font-weight:700;src:url(${url('fuentes/courier-prime-700.woff2')}) format('woff2')}
@font-face{font-family:'Courier Prime';font-style:italic;font-weight:400;src:url(${url('fuentes/courier-prime-400-italic.woff2')}) format('woff2')}
:root{--naranja:#FF9A00;--naranja-tx:#B35C00;--tinta:#141414;--tx2:#4A4640;--tx3:#77716A;--linea:#E3DFD8;--papel:#F6F5F2}
*{box-sizing:border-box}
html,body{margin:0}
body{font:400 10.5pt/1.42 'Courier Prime','Courier New',monospace;color:var(--tinta);-webkit-print-color-adjust:exact;print-color-adjust:exact}
a{color:var(--tinta)}
.cab{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;padding-bottom:12px;border-bottom:3px solid var(--tinta)}
.cab .logo svg{height:46px;width:auto;display:block}
.cab .lema{margin:6px 0 0;font-size:9pt;color:var(--tx3)}
.cab .tit{text-align:right}
.cab .tit b{display:block;font:700 30pt/1 'Courier Prime',monospace;letter-spacing:.06em}
.cab .tit span{display:block;margin-top:6px;font-weight:700;font-size:11pt}
.cab .tit small{display:block;margin-top:2px;font-size:8.5pt;color:var(--tx3)}
.leyenda{display:flex;gap:16px;flex-wrap:wrap;margin:9px 0 0;font-size:8.3pt;color:var(--tx3)}
.destacados{margin:16px 0 4px;padding:13px 16px 12px;background:var(--papel);border-left:5px solid var(--naranja)}
.destacados h2{margin:0 0 7px;font:700 9pt/1 'Courier Prime',monospace;letter-spacing:.16em}
.destacados ol{margin:0;padding:0;list-style:none;counter-reset:d}
.destacados li{counter-increment:d;position:relative;padding-left:26px;margin:5px 0;font-weight:700;font-size:10.5pt}
.destacados li::before{content:counter(d);position:absolute;left:0;top:0;width:17px;height:17px;border-radius:50%;background:var(--tinta);color:#fff;font-size:8.5pt;line-height:17px;text-align:center}
section{margin-top:18px}
section h2{display:flex;align-items:center;gap:10px;margin:0 0 4px;padding-top:4px;font:700 11.5pt/1.35 'Courier Prime',monospace;letter-spacing:.14em;text-transform:uppercase;break-after:avoid}
section h2::before{content:"";width:11px;height:11px;background:var(--naranja);flex:none}
section h2 small{font:400 9.5pt 'Courier Prime',monospace;letter-spacing:.02em;text-transform:none;color:var(--tx3)}
section h2::after{content:"";flex:1;height:1px;background:var(--tinta)}
.arranque{break-inside:avoid}
.item{display:grid;grid-template-columns:30mm 1fr;gap:12px;padding:9px 0;border-bottom:1px dashed var(--linea);break-inside:avoid}
.cuando b{display:block;font-size:11pt;line-height:1.2}
.cuando .dia{font-size:10pt}
.cuando .nivel{display:block;margin-top:3px;font:700 7.3pt/1.25 'Courier Prime',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--naranja-tx)}
.que h3{margin:0;font:700 11pt/1.3 'Courier Prime',monospace}
.que p{margin:3px 0 0;color:var(--tx2);font-size:9.8pt}
.puntos{list-style:none;margin:5px 0 0;padding:0}
.puntos li{position:relative;padding-left:16px;margin:3px 0;font-size:9.8pt;color:var(--tx2)}
.puntos li::before{content:"";position:absolute;left:2px;top:.5em;width:7px;height:7px;background:var(--naranja)}
.meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:5px;font-size:8.3pt;color:var(--tx3)}
.estado{display:inline-flex;align-items:center;gap:5px;font-weight:700;padding:2px 7px 2px 6px;border-radius:999px;letter-spacing:.03em}
.estado i{width:7px;height:7px;border-radius:50%;display:inline-block}
.confirmado{background:#E9F5EE;color:#1E7A46}.confirmado i{background:#1E7A46}
.previsto{background:#FFF1DC;color:#9A4F00}.previsto i{background:#FF9A00}
.a_confirmar{background:#EFEDE9;color:#5E5953}.a_confirmar i{background:#A8A199}
.leyenda .estado{padding:1px 6px 1px 5px}
.fuentes a{color:var(--tx2)}
.notas{margin-top:18px;padding:10px 14px;border:1px solid var(--linea);font-size:8.8pt;color:var(--tx2);break-inside:avoid}
.notas b{display:block;margin-bottom:4px;font-size:8.3pt;letter-spacing:.14em;color:var(--tinta)}
.notas ul{margin:0;padding-left:16px}
</style></head><body>
<header class="cab">
  <div><div class="logo" id="logo"></div><p class="lema">Noticias de Tierra del Fuego AIAS</p></div>
  <div class="tit"><b>AGENDA</b><span>${esc(fechaLarga(D.fecha))}</span><small>${esc(D.etiqueta || `Edición de las ${D.edicion || '10:00'} · hora de Tierra del Fuego`)}</small></div>
</header>
<div class="leyenda">${Object.entries(ESTADOS).map(([k, e]) => `<span><span class="estado ${k}"><i></i>${e.txt}</span> ${e.ayuda}</span>`).join('')}</div>
${(D.destacados || []).length ? `<div class="destacados"><h2>LO MÁS IMPORTANTE</h2><ol>${D.destacados.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}
${secciones}
${(D.notas || []).length ? `<div class="notas"><b>NOTAS DE ESTA EDICIÓN</b><ul>${D.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
<script src="${url('marca.js')}"></script>
<script>document.getElementById('logo').innerHTML = window.LADOA_MARCA.logo({ color: '#141414', plana: true });</script>
</body></html>`;
}

async function armar(entrada, salida) {
  const D = JSON.parse(fs.readFileSync(entrada, 'utf8'));
  validar(D);
  const archivoHtml = salida.replace(/\.pdf$/i, '') + '.html';
  fs.writeFileSync(archivoHtml, html(D));
  const navegador = await chromium.launch();
  try {
    const pagina = await navegador.newPage();
    await pagina.goto(pathToFileURL(path.resolve(archivoHtml)).href);
    await pagina.evaluate(() => document.fonts.ready);
    const fecha = D.fecha.split('-').reverse().join('/');
    await pagina.pdf({
      path: salida, format: 'A4', printBackground: true,
      margin: { top: '14mm', bottom: '17mm', left: '14mm', right: '14mm' },
      displayHeaderFooter: true, headerTemplate: '<div></div>',
      footerTemplate: `<div style="width:100%;padding:0 14mm;font:8px 'DejaVu Sans Mono',monospace;color:#77716A;display:flex;justify-content:space-between">
        <span>LADO A · Agenda del ${fecha} · Armada con fuentes públicas: verificá antes de publicar.</span>
        <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
    });
  } finally { await navegador.close(); }
  const n = D.secciones.reduce((t, s) => t + (s.items || []).length, 0);
  console.log(`Listo: ${salida} (${n} hechos)`);
}

if (require.main === module) {
  const [entrada, salida] = process.argv.slice(2);
  if (!entrada || !salida) { console.log('Uso: node agenda/armar-pdf.js <datos.json> <salida.pdf>'); process.exit(1); }
  armar(entrada, salida).catch(e => { console.error(e.message); process.exit(1); });
}
module.exports = { armar, validar };

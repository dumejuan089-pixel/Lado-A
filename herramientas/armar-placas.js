const { chromium } = require('playwright'); const fs = require('fs');
/* Uso: node herramientas/armar-placas.js <carpeta-de-la-nota>/ [nombre]
   La carpeta tiene pubs.json, creditos.json y la foto <n>.jpg; las placas salen en <carpeta>/placas/.
   Necesita el sitio corriendo en local (ver herramientas/prueba-local/LEEME.md) y Playwright. */
const S = require('path').resolve(process.argv[2] || '.') + '/'; process.argv.splice(2, 1);
fs.mkdirSync(S + 'placas', { recursive: true });
const CRED = JSON.parse(fs.readFileSync(S + 'creditos.json'));
const VISTA = {};
const PUBS = JSON.parse(fs.readFileSync(S + 'pubs.json'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport:{ width:1280, height:900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8787/redaccion');
  await p.fill('input[name=usuario]','redaccion'); await p.fill('input[name=clave]','clave-de-prueba-123'); await p.press('input[name=clave]','Enter');
  await p.waitForTimeout(2000);
  const SOLO = process.argv.slice(2); for (const pub of PUBS) { if (SOLO.length && !SOLO.includes(pub.n)) continue;
    const foto = fs.existsSync(S + pub.n + '.jpg') ? 'data:image/jpeg;base64,' + fs.readFileSync(S + pub.n + '.jpg').toString('base64') : null;
    const imgs = await p.evaluate(async ({ pub, foto, cred, vista }) => {
      let img = null; if (foto) { img = new Image(); img.src = foto; await img.decode(); }
      D.comun = Object.assign({}, D.comun, { fmt:'4:5', seccion:pub.sec, ciudad:pub.ciudad, copy:'', cuerpo:'' });
      const sp = t => String(t || '').replace(/([^.])\.\s*$/, '$1');
      pub.pags.forEach(x => { ['bajada','dato','textoCuerpo','titulo','textoTitulo'].forEach(k => { if (x[k]) x[k] = sp(x[k]); }); });
      D.paginas = pub.pags.map((x, i) => Object.assign({}, BASE_PAGINA, x, i === 0 ? (img ? { credito:cred || '', marco:'sangre' } : { tpl:'urgente', etiqueta:pub.sec, hora:'' }) : {}));
      fotos = D.paginas.map((_, i) => i === 0 ? img : null); vistas = D.paginas.map(() => Object.assign({ zoom:1, fx:0, fy:0 }, vista));
      return D.paginas.map((_, i) => imagenDe(i, 'image/jpeg'));
    }, { pub, foto, cred: CRED[pub.n], vista: VISTA[pub.n] || {} });
    imgs.forEach((u, i) => fs.writeFileSync(`${S}placas/${pub.n}-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
    console.log(pub.n, imgs.length);
  }
  console.log(errs.join('\n') || 'sin errores'); await b.close();
})();

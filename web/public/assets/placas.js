/* =========================================================================
   LADO A · Motor de placas para Instagram y Facebook
   Dibuja las placas en un <canvas> de 1080 px de ancho con la letra de
   máquina de escribir (Courier Prime). Lo usan el panel de Redacción y el
   generador sin conexión. Necesita marca.js (window.LADOA_MARCA).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.LADOA_MARCA;
  var C = { naranja:'#FF9A00', naranjaTexto:'#C96A00', tinta:'#141414', blanco:'#FFFFFF', gris:'#77716A', linea:'#E3DFD8', papel:'#F6F5F2' };
  var FAM = "'Courier Prime'";
  var SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";   // palo seco, para las bajadas
  var F = {
    '4:5':  { H:1350, m:60, top:62, bottom:60, cut:14, tab:48, photoMin:.40, t:{ max:96, min:44, lines:6 }, sub:28,
              u:{ max:104, min:48, lines:7 }, c:{ max:66, min:36, lines:8 }, n:{ max:400 }, d:{ max:60, min:34, lines:5 }, x:{ hmax:74, hmin:44, bmax:40, bmin:26 } },
    '1:1':  { H:1080, m:56, top:56, bottom:54, cut:12, tab:44, photoMin:.36, t:{ max:84, min:40, lines:5 }, sub:26,
              u:{ max:92, min:44, lines:6 }, c:{ max:58, min:34, lines:6 }, n:{ max:300 }, d:{ max:52, min:32, lines:4 }, x:{ hmax:64, hmin:40, bmax:36, bmin:24 } },
    '9:16': { H:1920, m:70, top:170, bottom:230, cut:16, tab:54, photoMin:.40, t:{ max:104, min:48, lines:8 }, sub:32,
              u:{ max:116, min:52, lines:9 }, c:{ max:74, min:40, lines:10 }, n:{ max:460 }, d:{ max:68, min:38, lines:7 }, x:{ hmax:84, hmin:48, bmax:44, bmin:28 } }
  };
  var K = 0.38155;                 // inclinación de la A (para las viñetas)
  var CAP = 0.62;                  // alto de mayúscula de Courier Prime (se mide al cargar)
  var CAP_S = 0.727;               // alto de mayúscula de Inter (se mide al cargar)

  /* ------------------------------ texto ------------------------------ */
  function fuente(ctx, peso, size, italica, sans) { ctx.font = (italica ? 'italic ' : '') + peso + ' ' + size + 'px ' + (sans ? SANS : FAM); }
  function limpiar(t) { return String(t || '').replace(/\*/g, '').replace(/\r/g, ''); }   // títulos de un solo color
  function palabras(t) {
    var out = [];
    limpiar(t).split('\n').forEach(function (linea, i) {
      if (i) out.push({ br:true });
      linea.split(/\s+/).filter(Boolean).forEach(function (w) { out.push({ s:w }); });
    });
    return out;
  }
  function medir(ctx, ws) { ws.forEach(function (w) { if (!w.br) w.w = ctx.measureText(w.s).width; }); }
  function partir(ws, maxW, sp) {
    var lines = [], L = { items:[], w:0 };
    ws.forEach(function (w) {
      if (w.br) { lines.push(L); L = { items:[], w:0 }; return; }
      var add = (L.items.length ? sp : 0) + w.w;
      if (L.items.length && L.w + add > maxW) { lines.push(L); L = { items:[w], w:w.w }; }
      else { L.items.push(w); L.w += add; }
    });
    lines.push(L);
    while (lines.length > 1 && !lines[lines.length - 1].items.length) lines.pop();
    return lines;
  }
  function altoBloque(size, n, lh, sans) { return size * ((sans ? CAP_S : CAP) + (n - 1) * lh + .26); }
  /* El tamaño más grande que entra; después equilibra el largo de las líneas */
  function ajustar(ctx, texto, o) {
    var ws = palabras(texto), best = null;
    for (var size = o.max; size >= o.min; size -= 2) {
      fuente(ctx, o.peso, size, o.italica, o.sans); medir(ctx, ws);
      var sp = ctx.measureText(' ').width, lines = partir(ws, o.maxW, sp);
      var ancho = Math.max.apply(null, [0].concat(lines.map(function (l) { return l.w; })));
      best = { size:size, lines:lines, sp:sp, peso:o.peso, italica:o.italica, sans:!!o.sans, lh:o.lh, h:altoBloque(size, lines.length, o.lh, o.sans), ws:ws };
      if (lines.length <= o.maxLines && best.h <= o.maxH && ancho <= o.maxW + .5) break;
    }
    if (o.equilibrar !== false && best.lines.length > 1) {
      var n = best.lines.length, lo = o.maxW * .5, hi = o.maxW;
      fuente(ctx, o.peso, best.size, o.italica, o.sans);
      for (var i = 0; i < 16; i++) { var mid = (lo + hi) / 2; if (partir(ws, mid, best.sp).length <= n) hi = mid; else lo = mid; }
      best.lines = partir(ws, Math.max(hi, o.maxW * .74) + .5, best.sp);
    }
    best.h = altoBloque(best.size, best.lines.length, o.lh, o.sans);
    return best;
  }
  function escribir(ctx, B, x, top, color, anchoCentrado) {    // con anchoCentrado, cada línea va centrada en ese ancho
    fuente(ctx, B.peso, B.size, B.italica, B.sans); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
    B.lines.forEach(function (L, i) {
      var cx = anchoCentrado ? x + (anchoCentrado - L.w) / 2 : x, base = top + (B.sans ? CAP_S : CAP) * B.size + i * B.lh * B.size;
      L.items.forEach(function (w) { ctx.fillText(w.s, cx, base); cx += w.w + B.sp; });
    });
  }
  function rotulo(ctx, texto, x, y, size, color, peso, align) {   // mayúsculas espaciadas
    fuente(ctx, peso || 700, size); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
    var t = String(texto || '').toUpperCase().trim(), tr = size * .08, chars = Array.from(t);
    var anchos = chars.map(function (c) { return ctx.measureText(c).width; });
    var w = anchos.reduce(function (a, b) { return a + b; }, 0) + tr * Math.max(0, chars.length - 1);
    var cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    chars.forEach(function (c, i) { ctx.fillText(c, cx, y); cx += anchos[i] + tr; });
    return w;
  }
  function viñeta(ctx, x, yb, w, h) { var d = h * K; ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x + d, yb - h); ctx.lineTo(x + d + w, yb - h); ctx.lineTo(x + w, yb); ctx.closePath(); ctx.fill(); }

  /* ------------------------------ piezas comunes ------------------------------ */
  function fechaCorta(S) { return ''; }          // las placas no llevan fecha
  function pie(ctx, W, H, f, S, opts) {
    opts = opts || {};
    var yb = H - f.bottom, d = 40;
    ctx.fillStyle = C.linea; ctx.fillRect(f.m, yb - d - 22, W - 2 * f.m, 2);
    if (!opts.sinLogo) M.dibujarLogo(ctx, f.m, yb - d, d, C.tinta);
    if (S.deslizar) {
      var ym = yb - d / 2, xf = W - f.m, x0 = xf - 74;     // flecha llena y gruesa, sin texto
      ctx.save(); ctx.fillStyle = C.naranja; ctx.beginPath();
      ctx.moveTo(x0, ym - 8); ctx.lineTo(xf - 30, ym - 8); ctx.lineTo(xf - 30, ym - 22); ctx.lineTo(xf, ym);
      ctx.lineTo(xf - 30, ym + 22); ctx.lineTo(xf - 30, ym + 8); ctx.lineTo(x0, ym + 8); ctx.closePath(); ctx.fill(); ctx.restore();
    } else {
      var der = [S.ciudad, fechaCorta(S)].filter(Boolean).join(' · ');
      if (opts.der != null) der = opts.der;
      if (der) rotulo(ctx, der, W - f.m, yb - d / 2 + CAP * 18 / 2, 18, C.gris, 400, 'right');
    }
    return yb - d - 22;          // y del filete
  }
  function cabecera(ctx, W, f, izq, der, colorIzq) {
    var y = f.top + 24;
    ctx.fillStyle = C.naranja; ctx.fillRect(f.m, y - 17, 12, 12);
    rotulo(ctx, izq, f.m + 24, y, 20, colorIzq || C.tinta, 700);
    if (der) rotulo(ctx, der, W - f.m, y, 18, C.gris, 400, 'right');
    ctx.fillStyle = C.linea; ctx.fillRect(f.m, y + 22, W - 2 * f.m, 2);
    return y + 24;
  }
  function pestana(ctx, x, yc, h, texto) {
    var fs = Math.round(h * .42), t = String(texto || '').toUpperCase().trim(); if (!t) return;
    fuente(ctx, 700, fs); var tr = fs * .08, w = 0;
    Array.from(t).forEach(function (c) { w += ctx.measureText(c).width + tr; }); w -= tr;
    var pad = h * .42;
    ctx.fillStyle = C.naranja; ctx.fillRect(x, Math.round(yc - h / 2), w + pad * 2, h);
    rotulo(ctx, t, x + pad, Math.round(yc + CAP * fs / 2), fs, C.tinta, 700);
  }

  /* ------------------------------ foto ------------------------------ */
  function cubrir(ctx, foto, vista, r, alRegistrar) {
    if (!foto || r.w <= 0 || r.h <= 0) return;
    var iw = foto.naturalWidth || foto.width, ih = foto.naturalHeight || foto.height;
    var base = Math.max(r.w / iw, r.h / ih), s = base * (vista.zoom || 1), dw = iw * s, dh = ih * s;
    var mx = (dw - r.w) / 2, my = (dh - r.h) / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    ctx.drawImage(foto, r.x + (r.w - dw) / 2 + (vista.fx || 0) * mx, r.y + (r.h - dh) / 2 + (vista.fy || 0) * my, dw, dh);
    ctx.restore();
    if (alRegistrar) alRegistrar({ mx:mx, my:my });
  }
  /* La foto partida por el corte de la A, con la pestaña de sección encima */
  function fotoCortada(ctx, r, f, o) {
    if (o.foto) cubrir(ctx, o.foto, o.vista, r, o.alRegistrar);
    else {
      ctx.fillStyle = C.papel; ctx.fillRect(r.x, r.y, r.w, r.h);
      fuente(ctx, 400, 22); ctx.fillStyle = '#B8B2A9'; ctx.textAlign = 'center';
      ctx.fillText('[ ACÁ VA LA FOTO ]', r.x + r.w / 2, r.y + r.h * .4); ctx.textAlign = 'start';
    }
    // sin línea que corte la foto: la etiqueta va apoyada en el borde de abajo, justo arriba del título
    if (o.etiqueta) pestana(ctx, Math.max(r.x, f.m), Math.round(r.y + r.h), f.tab, o.etiqueta);
    credito(ctx, r, o.S);
  }
  function credito(ctx, r, S) {                 // crédito de la foto, de costado
    var cred = (S.credito || '').trim();
    if (!cred) return;
    ctx.save(); fuente(ctx, 400, 17); ctx.textBaseline = 'alphabetic';
    var inset = r.x > 0;
    ctx.translate(inset ? r.x + r.w + 30 : r.x + r.w - 18, r.y + r.h); ctx.rotate(-Math.PI / 2);
    if (!inset) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6; }
    ctx.fillStyle = inset ? C.gris : C.blanco; ctx.fillText(cred, 0, 0); ctx.restore();
  }
  function kt(S) { var k = Number(S.tamTitulo); return k >= .5 && k <= 1.3 ? k : 1; }   // tamaño del título elegido en la Redacción
  function etiquetaSeccion(S) { return S.seccion || 'Noticias'; }

  /* ============================ PLANTILLAS ============================ */
  function noticia(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m;
    ctx.fillStyle = C.blanco; ctx.fillRect(0, 0, W, H);
    var fil = pie(ctx, W, H, f, S);
    var Bj = (S.bajada || '').trim() ? ajustar(ctx, S.bajada, { peso:500, sans:true, max:Math.round(f.sub * 1.08), min:f.sub - 4, maxW:maxW, maxLines:3, maxH:f.sub * 4.8, lh:1.36, equilibrar:false }) : null;
    var abajo = fil - 40, top0 = m + H * f.photoMin + 46;
    var T = ajustar(ctx, S.titulo || ' ', { peso:700, max:Math.round(f.t.max * kt(S)), min:Math.round(f.t.min * kt(S)), maxW:maxW, maxLines:f.t.lines, maxH:(abajo - (Bj ? Bj.h + 26 : 0)) - top0, lh:1.12 });
    var tTop = abajo - (Bj ? Bj.h + 26 : 0) - T.h;
    var r = S.marco === 'sangre' ? { x:0, y:0, w:W, h:tTop - 46 } : { x:m, y:m, w:maxW, h:tTop - 46 - m };
    fotoCortada(ctx, r, f, { foto:o.foto, vista:o.vista, alRegistrar:o.alRegistrar, S:S, etiqueta:etiquetaSeccion(S) });
    escribir(ctx, T, m, tTop, C.tinta);
    if (Bj) escribir(ctx, Bj, m, tTop + T.h + 26, '#4A4640');
  }

  function urgente(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m, marco = 14;
    ctx.fillStyle = C.blanco; ctx.fillRect(0, 0, W, H);
    var y = f.top + 24;
    ctx.fillStyle = C.naranja; ctx.beginPath(); ctx.arc(m + 9, y - 7, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,154,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m + 9, y - 7, 17, 0, Math.PI * 2); ctx.stroke();
    rotulo(ctx, S.etiqueta || 'Último momento', m + 40, y, 22, C.naranjaTexto, 700);
    var hora = (S.hora || '').trim();
    if (hora) rotulo(ctx, hora + (/hs$/i.test(hora) ? '' : ' HS'), W - m, y, 22, C.tinta, 700, 'right');
    ctx.fillStyle = C.linea; ctx.fillRect(m, y + 22, maxW, 2);
    var top = y + 24 + (o.foto ? 30 : 40);
    if (S.ciudad) { rotulo(ctx, S.ciudad + ' —', m, top + CAP * 22, 22, C.gris, 700); top += 52; }
    var fil = pie(ctx, W, H, f, S, { der:fechaCorta(S) });
    var Bj = (S.bajada || '').trim() ? ajustar(ctx, S.bajada, { peso:500, sans:true, max:Math.round(f.sub * 1.08), min:f.sub - 4, maxW:maxW, maxLines:3, maxH:f.sub * 4.8, lh:1.36, equilibrar:false }) : null;
    var T;
    if (o.foto) {
      var abajo = fil - 40;
      T = ajustar(ctx, S.titulo || ' ', { peso:700, max:Math.round(f.t.max * kt(S)), min:Math.round(f.t.min * kt(S)), maxW:maxW, maxLines:f.t.lines, maxH:(abajo - (Bj ? Bj.h + 26 : 0)) - (top + H * .28 + 40), lh:1.12 });
      var tTop = abajo - (Bj ? Bj.h + 26 : 0) - T.h;
      var r = S.marco === 'sangre' ? { x:marco, y:top, w:W - 2 * marco, h:tTop - 44 - top } : { x:m, y:top, w:maxW, h:tTop - 44 - top };
      fotoCortada(ctx, r, f, { foto:o.foto, vista:o.vista, alRegistrar:o.alRegistrar, S:S, etiqueta:'' });
      escribir(ctx, T, m, tTop, C.tinta);
      if (Bj) escribir(ctx, Bj, m, tTop + T.h + 26, '#4A4640');
    } else {
      var avail = (fil - 40) - top - (Bj ? Bj.h + 26 : 0);
      T = ajustar(ctx, S.titulo || ' ', { peso:700, max:Math.round(f.u.max * kt(S)), min:Math.round(f.u.min * kt(S)), maxW:maxW, maxLines:f.u.lines, maxH:avail, lh:1.1 });
      var rTop = top + T.h + (Bj ? Bj.h + 26 : 0) + 50, rBot = fil - 30;
      if (rBot - rTop > H * .2) {         // la A de la tecla, gigante y en línea fina
        var AH = Math.min(H * .7, (rBot - rTop) * 1.6);
        M.dibujarALinea(ctx, W - AH * .78, rBot - AH * .79, AH, 'rgba(255,154,0,.75)', 3);
      }
      escribir(ctx, T, m, top, C.tinta);
      if (Bj) escribir(ctx, Bj, m, top + T.h + 26, '#4A4640');
    }
    ctx.fillStyle = C.naranja;
    ctx.fillRect(0, 0, W, marco); ctx.fillRect(0, H - marco, W, marco); ctx.fillRect(0, 0, marco, H); ctx.fillRect(W - marco, 0, marco, H);
  }

  function cita(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m;
    ctx.fillStyle = C.blanco; ctx.fillRect(0, 0, W, H);
    var hb = cabecera(ctx, W, f, etiquetaSeccion(S), fechaCorta(S));
    var fil = pie(ctx, W, H, f, S, { der:S.ciudad || '' });
    var autor = (S.autor || '').trim(), cargo = (S.cargo || '').trim();
    var d = o.foto ? Math.round(f.tab * 2.8) : 0, nameS = Math.round(f.sub * 1.05), roleS = Math.round(f.sub * .86);
    var attrH = Math.max(d, (autor ? nameS * 1.4 : 0) + (cargo ? roleS * 1.3 : 0));
    var qS = Math.round(f.c.max * 4.2); fuente(ctx, 700, qS);
    var qm = ctx.measureText('“'), qTop = qm.actualBoundingBoxAscent || qS * .6, qBot = -(qm.actualBoundingBoxDescent || -qS * .3);
    var qH = (qTop - qBot) + 26;
    var regTop = hb + 40, regBot = fil - 40;
    var Q = ajustar(ctx, S.cita || ' ', { peso:400, italica:true, max:Math.round(f.c.max * kt(S)), min:Math.round(f.c.min * kt(S)), maxW:maxW, maxLines:f.c.lines, maxH:(regBot - regTop) - qH - (attrH ? attrH + 48 : 0), lh:1.24 });
    var gh = qH + Q.h + (attrH ? attrH + 48 : 0);
    var y = Math.round(regTop + Math.max(0, (regBot - regTop - gh) * .45));
    fuente(ctx, 700, qS); ctx.fillStyle = C.naranja; ctx.textBaseline = 'alphabetic'; ctx.fillText('“', m - qS * .08, y + qTop);
    y += qH;
    escribir(ctx, Q, m, y, C.tinta);
    y += Q.h + 48;
    if (attrH) {
      var x = m;
      if (o.foto) {
        var cx = m + d / 2, cy = y + d / 2;
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, d / 2 - 8, 0, Math.PI * 2); ctx.clip();
        cubrir(ctx, o.foto, o.vista, { x:cx - d / 2 + 8, y:cy - d / 2 + 8, w:d - 16, h:d - 16 }, o.alRegistrar); ctx.restore();
        ctx.strokeStyle = C.naranja; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.stroke();
        x += d + 28;
      } else { ctx.fillStyle = C.naranja; ctx.fillRect(m, y + nameS * .32, 40, 4); x += 58; }
      var bloque = (autor ? nameS * 1.4 : 0) + (cargo ? roleS * 1.3 : 0), ty = o.foto ? y + d / 2 - bloque / 2 : y;
      if (autor) rotulo(ctx, autor, x, ty + CAP * nameS, nameS, C.tinta, 700);
      if (cargo) { fuente(ctx, 400, roleS); ctx.fillStyle = C.gris; ctx.fillText(cargo, x, ty + (autor ? nameS * 1.4 : 0) + CAP * roleS); }
    }
  }

  function dato(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m;
    ctx.fillStyle = C.blanco; ctx.fillRect(0, 0, W, H);
    var hb = cabecera(ctx, W, f, etiquetaSeccion(S), fechaCorta(S));
    var fil = pie(ctx, W, H, f, S, { der:S.ciudad || '' });
    var fuenteTxt = '', fS = Math.round(f.sub * .82), fuenteH = fuenteTxt ? fS * 1.2 + 30 : 0;
    var num = (S.numero || '').trim() || '0';
    fuente(ctx, 700, 100); var w100 = ctx.measureText(num).width || 1;
    var regTop = hb + 50, regBot = fil - 40;
    var nS = Math.min(f.n.max, Math.floor(maxW / w100 * 100 * .98), Math.floor((regBot - regTop) * .5 / CAP));
    var nCap = CAP * nS;
    var D = ajustar(ctx, S.dato || ' ', { peso:700, max:Math.round(f.d.max * kt(S)), min:Math.round(f.d.min * kt(S)), maxW:maxW, maxLines:f.d.lines, maxH:(regBot - regTop) - nCap - 60 - fuenteH, lh:1.16 });
    var gh = nCap + 60 + D.h + fuenteH, y = Math.round(regTop + Math.max(0, (regBot - regTop - gh) * .45));
    fuente(ctx, 700, nS); ctx.fillStyle = C.tinta; ctx.textBaseline = 'alphabetic'; ctx.fillText(num, m - nS * .02, y + nCap);
    ctx.fillStyle = C.naranja; ctx.fillRect(m, y + nCap + 26, Math.min(120, maxW), 8);   // subrayado corto debajo del número
    y += nCap + 60;
    escribir(ctx, D, m, y, C.tinta);
    y += D.h;
    if (fuenteTxt) { fuente(ctx, 400, fS); ctx.fillStyle = C.gris; ctx.fillText(/^fuente/i.test(fuenteTxt) ? fuenteTxt : 'Fuente: ' + fuenteTxt, m, y + 30 + CAP * fS); }
  }

  function cuerpo(ctx, texto, o) {
    var items = [], hueco = false;
    limpiar(texto).split('\n').forEach(function (l) {
      var t = l.trim(); if (!t) { hueco = true; return; }
      var bul = /^[-•·]\s+/.test(t);
      items.push({ bul:bul, txt:bul ? t.replace(/^[-•·]\s+/, '').replace(/([^.])\.$/, '$1') : t, gap:hueco && items.length > 0 }); hueco = false;   // viñetas sin punto final
    });
    var res = null;
    for (var size = o.max; size >= o.min; size -= 1) {
      fuente(ctx, 400, size, false, true);            // los puntos van en palo seco
      var sp = ctx.measureText(' ').width, ind = size * 1.3, lh = 1.4, h = 0;
      var out = items.map(function (it, i) {
        var ws = palabras(it.txt); medir(ctx, ws);
        var lines = partir(ws, o.maxW - (it.bul ? ind : 0), sp), antes = i === 0 ? 0 : size * (it.gap ? 1.5 : 1.15);   // más aire entre punto y punto
        h += antes + size * (CAP_S + (lines.length - 1) * lh) + size * .26;
        return { bul:it.bul, lines:lines, sp:sp, antes:antes };
      });
      res = { size:size, items:out, h:h, ind:ind, lh:lh };
      if (h <= o.maxH) break;
    }
    return res;
  }
  function texto(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m;
    ctx.fillStyle = C.blanco; ctx.fillRect(0, 0, W, H);
    var hb = cabecera(ctx, W, f, etiquetaSeccion(S), (S.pagina || '').trim() || fechaCorta(S));
    var fil = pie(ctx, W, H, f, S, { der:S.ciudad || '' });
    var regTop = hb + 50, regBot = fil - 40, tt = (S.textoTitulo || '').trim();
    var T = tt ? ajustar(ctx, tt, { peso:700, max:Math.round(f.x.hmax * kt(S)), min:Math.round(f.x.hmin * kt(S)), maxW:maxW, maxLines:3, maxH:(regBot - regTop) * .4, lh:1.12 }) : null;
    var gap = T ? 44 : 0;
    var Bd = cuerpo(ctx, S.textoCuerpo, { max:f.x.bmax, min:f.x.bmin, maxW:maxW, maxH:(regBot - regTop) - (T ? T.h + gap : 0) });
    var gh = (T ? T.h + gap : 0) + Bd.h, y = Math.round(regTop + Math.max(0, (regBot - regTop - gh) * .4));
    if (T) { escribir(ctx, T, m, y, C.tinta); y += T.h + gap; }
    Bd.items.forEach(function (it) {
      y += it.antes;
      var B = { size:Bd.size, lines:it.lines, sp:it.sp, peso:400, sans:true, lh:Bd.lh };
      if (it.bul) { ctx.fillStyle = C.naranja; viñeta(ctx, m, y + CAP_S * Bd.size, Bd.size * .2, CAP_S * Bd.size); }
      escribir(ctx, B, m + (it.bul ? Bd.ind : 0), y, '#2B2825');
      y += Bd.size * (CAP_S + (it.lines.length - 1) * Bd.lh) + Bd.size * .26;
    });
  }

  /* SIMPLE: el logo de LADO A y el texto. Con foto, la foto arriba y el texto abajo (o la foto sola).
     Sirve para cualquier página de un carrusel. */
  function simple(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m, d = Math.round(f.tab * 1.45), yTop = f.top;
    ctx.fillStyle = C.blanco; ctx.fillRect(0, 0, W, H);
    M.dibujarLogo(ctx, m, yTop, d, C.tinta);
    var pg = (S.pagina || '').trim();
    if (pg) rotulo(ctx, pg, W - m, yTop + d / 2 + CAP * 26 / 2, 26, C.gris, 700, 'right');
    ctx.fillStyle = C.linea; ctx.fillRect(m, yTop + d + 26, maxW, 2);
    var fil = pie(ctx, W, H, f, S, { sinLogo:true }), txt = (S.textoSimple || '').trim();
    if (o.foto) {
      var top = yTop + d + 56, bot = fil - 38;
      var T = txt ? ajustar(ctx, txt, { peso:400, sans:true, max:f.x.bmax + 4, min:f.x.bmin, maxW:maxW, maxLines:7, maxH:(bot - top) * .34, lh:1.35, equilibrar:false }) : null;
      var r = { x:m, y:top, w:maxW, h:(T ? bot - T.h - 36 : bot) - top };
      cubrir(ctx, o.foto, o.vista, r, o.alRegistrar);
      credito(ctx, r, S);
      if (T) escribir(ctx, T, m, r.y + r.h + 36, C.tinta);
      return;
    }
    var regTop = yTop + d + 70, regBot = fil - 40;
    var B = ajustar(ctx, txt || ' ', { peso:400, sans:true, max:f.x.hmax - 10, min:26, maxW:maxW, maxLines:40, maxH:regBot - regTop, lh:1.4, equilibrar:false });
    var y = Math.round(regTop + Math.max(0, (regBot - regTop - B.h) * .42));
    escribir(ctx, B, m, y, C.tinta);
  }

  /* FESTEJO: para historias. La foto ocupa todo, el título grande en blanco abajo
     y el logo de LADO A chiquito. Deja libres los bordes que tapa Instagram. */
  function festejo(ctx, W, H, f, o) {
    var S = o.S, m = f.m, maxW = W - 2 * m, story = H > 1600;
    ctx.fillStyle = C.tinta; ctx.fillRect(0, 0, W, H);
    if (o.foto) cubrir(ctx, o.foto, o.vista, { x:0, y:0, w:W, h:H }, o.alRegistrar);
    else {
      fuente(ctx, 400, 26); ctx.fillStyle = '#6E6A64'; ctx.textAlign = 'center';
      ctx.fillText('[ ACÁ VA LA FOTO ]', W / 2, H * .4); ctx.textAlign = 'start';
    }
    /* sombra suave abajo para que el texto se lea sobre cualquier foto */
    var g = ctx.createLinearGradient(0, H * .42, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,.82)');
    ctx.fillStyle = g; ctx.fillRect(0, H * .42, W, H * .58);
    var d = story ? 44 : 36, yLogo = H - (story ? 250 : f.bottom) - d;          // logo chiquito, arriba de la barra de respuestas
    ctx.save(); ctx.globalAlpha = 0; var anchoLogo = M.dibujarLogo(ctx, -9999, -9999, d, C.blanco); ctx.restore();
    M.dibujarLogo(ctx, Math.round((W - anchoLogo) / 2), yLogo, d, C.blanco);
    var abajo = yLogo - (story ? 70 : 50);
    var Bj = (S.bajada || '').trim() ? ajustar(ctx, S.bajada, { peso:500, sans:true, max:Math.round(f.sub * 1.1), min:f.sub - 4, maxW:maxW, maxLines:2, maxH:f.sub * 3.4, lh:1.3, equilibrar:false }) : null;
    var moderna = S.letraTitulo === 'moderna';      // letra moderna (Inter gruesa) o la de máquina
    var T = ajustar(ctx, S.titulo || ' ', { peso:moderna ? 800 : 700, sans:moderna, max:Math.round((story ? (moderna ? 140 : 132) : 104) * kt(S)), min:Math.round(44 * kt(S)), maxW:maxW, maxLines:5, maxH:H * .34, lh:moderna ? 1.02 : 1.08 });
    var pos = S.posTexto === 'centro' || S.posTexto === 'medio' ? S.posTexto : 'izq', centrado = pos !== 'izq';
    var bloque = T.h + (Bj ? Bj.h + 24 : 0);
    var tTop = pos === 'medio' ? Math.round((H - bloque) / 2 + 22) : abajo - bloque;
    if (pos === 'medio') {             // en el medio: sombra pareja detrás del texto
      var g2 = ctx.createLinearGradient(0, tTop - 160, 0, tTop + bloque + 160);
      g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(.5, 'rgba(0,0,0,.45)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, tTop - 160, W, bloque + 320);
    }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18;
    ctx.fillStyle = C.naranja; ctx.fillRect(centrado ? Math.round(W / 2 - 32) : m, tTop - 44, 64, 10);   // rayita naranja de la marca
    escribir(ctx, T, m, tTop, C.blanco, centrado ? maxW : 0);
    if (Bj) escribir(ctx, Bj, m, tTop + T.h + 24, 'rgba(255,255,255,.9)', centrado ? maxW : 0);
    ctx.restore();
    credito(ctx, { x:0, y:0, w:W, h:H * .55 }, S);
  }

  /* FOTO SOLA: para las páginas de un carrusel que son solo fotos. La foto ocupa toda la placa,
     Si la foto es nuestra (S.propia = 'si'), lleva la marca de agua: el logo de LADO A chiquito y «Prensa LADO A».
     Si es de otro, no lleva marca: solo el crédito que se escriba. */
  function foto(ctx, W, H, f, o) {
    var S = o.S, m = f.m, story = H > 1600;
    ctx.fillStyle = C.tinta; ctx.fillRect(0, 0, W, H);
    if (o.foto) cubrir(ctx, o.foto, o.vista, { x:0, y:0, w:W, h:H }, o.alRegistrar);
    else {
      fuente(ctx, 400, 26); ctx.fillStyle = '#6E6A64'; ctx.textAlign = 'center';
      ctx.fillText('[ ACÁ VA LA FOTO ]', W / 2, H * .45); ctx.textAlign = 'start';
    }
    var d = story ? 34 : 28, yb = H - (story ? 250 : 44);        // en historias, arriba de la barra de respuestas
    var propia = S.propia === 'si', cred = propia ? 'Prensa LADO A' : (S.credito || '').trim();
    if (!propia && !cred) return;                                // foto de otro sin crédito: limpia, sin marca
    var g = ctx.createLinearGradient(0, yb - d - 110, 0, H);      // sombra suave abajo para que se lean el logo y el crédito
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, propia ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.35)');
    ctx.fillStyle = g; ctx.fillRect(0, yb - d - 110, W, H - (yb - d - 110));
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10;
    if (propia) {                                                 // marca de agua solo en las fotos nuestras
      M.dibujarLogo(ctx, m, yb - d, d, C.blanco);
      rotulo(ctx, cred, W - m, Math.round(yb - d / 2 + CAP * 17 / 2), 17, C.blanco, 700, 'right');
    } else {                                                      // foto de otro: solo el crédito, como lo escribieron
      fuente(ctx, 400, 18); ctx.fillStyle = C.blanco; ctx.textAlign = 'right';
      ctx.fillText(cred, W - m, Math.round(yb - d / 2 + 6)); ctx.textAlign = 'start';
    }
    ctx.restore();
  }

  var TPL = { noticia:noticia, urgente:urgente, cita:cita, dato:dato, texto:texto, simple:simple, festejo:festejo, foto:foto };

  /* opts: { tpl, fmt, S, foto, vista:{zoom,fx,fy}, escala, alRegistrar } */
  function render(ctx, opts) {
    var f = F[opts.fmt] || F['4:5'], W = 1080, H = f.H, e = opts.escala || 1;
    ctx.save(); ctx.setTransform(e, 0, 0, e, 0, 0); ctx.clearRect(0, 0, W, H);
    TPL[opts.tpl || 'noticia'](ctx, W, H, f, { S:opts.S || {}, foto:opts.foto || null, vista:opts.vista || {}, alRegistrar:opts.alRegistrar });
    ctx.restore();
  }
  function listo() {
    var cargas = ['400', '700', 'italic 400'].map(function (p) { return document.fonts.load(p + ' 40px ' + FAM, 'AÁaáÑñ“'); })
      .concat(document.fonts.load('500 40px Inter', 'AÁaáÑñ'), document.fonts.load('800 40px Inter', 'AÁaáÑñ¡!'));
    return Promise.all(cargas).catch(function () {}).then(function () {
      var c = document.createElement('canvas').getContext('2d');
      fuente(c, 700, 100); var mm = c.measureText('H');
      if (mm.actualBoundingBoxAscent) CAP = mm.actualBoundingBoxAscent / 100;
      fuente(c, 400, 100, false, true); mm = c.measureText('H');
      if (mm.actualBoundingBoxAscent) CAP_S = mm.actualBoundingBoxAscent / 100;
    });
  }
  function hoy() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  }
  window.Placas = {
    render:render, listo:listo, hoy:hoy, alto:function (fmt) { return (F[fmt] || F['4:5']).H; },
    FORMATOS:F, COLORES:C, PLANTILLAS:['noticia', 'urgente', 'cita', 'dato', 'texto', 'simple', 'festejo', 'foto'],
    SECCIONES:['Provinciales', 'Política nacional', 'Economía nacional', 'Internacional', 'Policiales', 'Sociedad', 'Deportes', 'Cultura', 'Servicios', 'Opinión', 'Historias'],
    CIUDADES:['Río Grande', 'Ushuaia', 'Tolhuin']
  };
})();

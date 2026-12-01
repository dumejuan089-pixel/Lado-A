/* LADO A · Marca: la tecla A con contorno y el logotipo a máquina.
   Lo usan la web, el panel de Redacción y el motor de placas. */
(function () {
  'use strict';
  var A_PATH = 'M568.2 310.1 675.7 650H708Q716.8 650 721.7 653Q726.5 655.9 728.9 664.1Q731.3 672.3 731.3 687.8Q731.3 703.4 728.9 711.5Q726.5 719.7 721.7 722.8Q716.8 726 708 726H550.8Q541.9 726 537.1 722.8Q532.2 719.7 529.8 711.5Q527.4 703.4 527.4 687.8Q527.4 672.3 529.8 664.1Q532.2 655.9 537.1 653Q541.9 650 550.8 650H582.7L566 596.3H431.1L414.4 650H441.8Q450.7 650 455.5 653Q460.3 655.9 462.7 664.1Q465.2 672.3 465.2 687.8Q465.2 703.4 462.7 711.5Q460.3 719.7 455.5 722.8Q450.7 726 441.8 726H292Q283.2 726 278.3 722.8Q273.5 719.7 271.1 711.5Q268.7 703.4 268.7 687.8Q268.7 672.3 271.1 664.1Q273.5 655.9 278.3 653Q283.2 650 292 650H323.2L417 362H355.1Q346.2 362 341.3 358.8Q336.5 355.7 334.1 347.5Q331.7 339.4 331.7 323.8Q331.7 308.2 334.1 300.1Q336.5 291.9 341.3 289Q346.2 286 355.1 286H530.8Q545.6 286 554.9 291.7Q564.1 297.5 568.2 310.1ZM498.1 362 452.6 520.3H544.9L500.4 362Z';
  var CORTE = [479.6, 519.2];          // el corte de la A (en un cuadro de 1000 × 1000)
  var LADO = 'M67.4 8.7Q67.4 12.2 66.8 14.1Q66.3 15.9 65.2 16.6Q64.1 17.3 62.1 17.3H43.7V81.9H73.3V55.6Q73.3 52.7 75.9 51.5Q78.4 50.3 84.4 50.3Q88.4 50.3 90.5 50.8Q92.7 51.4 93.5 52.5Q94.4 53.6 94.4 55.6V94.5Q94.4 97.4 93.1 98.7Q91.8 100 88.9 100H10.4Q8.3 100 7.2 99.3Q6.1 98.7 5.6 96.8Q5.1 94.9 5.1 91.4Q5.1 87.9 5.6 86Q6.1 84.2 7.2 83.4Q8.3 82.7 10.4 82.7H22.7V17.3H10.4Q8.3 17.3 7.2 16.6Q6.1 15.9 5.6 14.1Q5.1 12.2 5.1 8.7Q5.1 5.1 5.6 3.3Q6.1 1.4 7.2 0.7Q8.3 0 10.4 0H62.1Q64.1 0 65.2 0.7Q66.3 1.4 66.8 3.3Q67.4 5.1 67.4 8.7Z M170.7 5.5 195.1 82.7H202.4Q204.5 82.7 205.6 83.4Q206.7 84.1 207.2 85.9Q207.8 87.8 207.8 91.3Q207.8 94.9 207.2 96.7Q206.7 98.6 205.6 99.3Q204.5 100 202.4 100H166.7Q164.7 100 163.6 99.3Q162.5 98.6 162 96.7Q161.4 94.9 161.4 91.3Q161.4 87.8 162 85.9Q162.5 84.1 163.6 83.4Q164.7 82.7 166.7 82.7H174L170.2 70.5H139.5L135.7 82.7H142Q144 82.7 145.1 83.4Q146.2 84.1 146.7 85.9Q147.3 87.8 147.3 91.3Q147.3 94.9 146.7 96.7Q146.2 98.6 145.1 99.3Q144 100 142 100H107.9Q105.9 100 104.8 99.3Q103.7 98.6 103.2 96.7Q102.6 94.9 102.6 91.3Q102.6 87.8 103.2 85.9Q103.7 84.1 104.8 83.4Q105.9 82.7 107.9 82.7H115L136.3 17.3H122.2Q120.2 17.3 119.1 16.6Q118 15.8 117.5 14Q116.9 12.1 116.9 8.6Q116.9 5.1 117.5 3.2Q118 1.3 119.1 0.7Q120.2 0 122.2 0H162.2Q165.5 0 167.6 1.3Q169.8 2.6 170.7 5.5ZM154.8 17.3 144.4 53.2H165.4L155.3 17.3Z M304.2 50Q304.2 65.8 298.6 77Q292.9 88.3 282.3 94.1Q271.7 100 257 100H217.3Q215.2 100 214.2 99.3Q213.1 98.7 212.5 96.8Q212 94.9 212 91.4Q212 87.9 212.5 86Q213.1 84.2 214.2 83.4Q215.2 82.7 217.3 82.7H225.4V17.3H217.3Q215.2 17.3 214.2 16.6Q213.1 15.9 212.5 14.1Q212 12.2 212 8.7Q212 5.1 212.5 3.3Q213.1 1.4 214.2 0.7Q215.2 0 217.3 0H257Q271.7 0 282.3 5.8Q292.9 11.6 298.6 22.9Q304.2 34.1 304.2 50ZM246.5 81.9H255.3Q268.3 81.9 275 73.8Q281.6 65.6 281.6 50Q281.6 34.3 275 26.2Q268.3 18.1 255.3 18.1H246.5Z M408.5 50Q408.5 65.7 402.7 77.5Q397 89.2 386.4 95.5Q375.9 101.9 362.1 101.9Q348.3 101.9 337.7 95.5Q327.2 89.2 321.4 77.5Q315.7 65.7 315.7 50Q315.7 34.2 321.4 22.5Q327.2 10.7 337.7 4.4Q348.3 -1.9 362.1 -1.9Q375.9 -1.9 386.4 4.4Q397 10.7 402.7 22.5Q408.5 34.2 408.5 50ZM338.2 50Q338.2 65.8 344.3 74.3Q350.4 82.7 362.1 82.7Q373.8 82.7 379.9 74.3Q385.9 65.8 385.9 50Q385.9 34.1 379.9 25.7Q373.8 17.3 362.1 17.3Q350.4 17.3 344.3 25.7Q338.2 34.1 338.2 50Z';                   // "LADO" en Courier Prime Bold, alto de mayúscula 100
  var TECLA_X = 439.82, TECLA_D = 162.00, TECLA_Y = -31.00, LOGO_W = 601.82;
  var n = 0;

  function teclaSVG(opts) {
    opts = opts || {};
    var id = 'tk' + (++n), plana = !!opts.plana;
    var aro = plana ? '#141414' : 'url(#' + id + 'r)', cara = plana ? '#FF9A00' : 'url(#' + id + 'c)';
    return '<defs>' + (plana ? '' :
      '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#454545"/><stop offset=".45" stop-color="#141414"/><stop offset="1" stop-color="#030303"/></linearGradient>' +
      '<radialGradient id="' + id + 'c" cx=".5" cy=".64" r=".66"><stop offset="0" stop-color="#FFAB24"/><stop offset=".7" stop-color="#FF9A00"/><stop offset="1" stop-color="#EE8500"/></radialGradient>') +
      '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/><rect y="' + CORTE[0] + '" width="1000" height="' + (CORTE[1] - CORTE[0]) + '" fill="#000"/></mask></defs>' +
      '<circle cx="500" cy="500" r="500" fill="' + aro + '"/>' + (plana ? '' : '<circle cx="500" cy="500" r="485" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="5"/>') +
      '<circle cx="500" cy="500" r="436" fill="#fff"/><circle cx="500" cy="500" r="421" fill="' + cara + '"/>' +
      '<path d="' + A_PATH + '" fill="#fff" mask="url(#' + id + 'm)"/>';
  }
  /* <svg> completo de la tecla sola */
  function tecla(opts) {
    opts = opts || {};
    return '<svg class="' + (opts.clase || 'tecla') + '" viewBox="0 0 1000 1000" aria-hidden="true">' + teclaSVG(opts) + '</svg>';
  }
  /* <svg> del logotipo: LADO + tecla. color = color de "LADO" */
  function logo(opts) {
    opts = opts || {};
    var color = opts.color || 'currentColor';
    return '<svg class="' + (opts.clase || 'logo-svg') + '" viewBox="0 ' + TECLA_Y + ' ' + LOGO_W + ' ' + TECLA_D + '" role="img" aria-label="LADO A">' +
      '<path fill="' + color + '" d="' + LADO + '"/>' +
      '<g transform="translate(' + TECLA_X + ' ' + TECLA_Y + ') scale(' + (TECLA_D / 1000) + ')"><g class="tecla-g">' + teclaSVG(opts) + '</g></g></svg>';
  }
  /* Dibuja la tecla en un canvas (versión plana, nítida en placas) */
  var P_A = typeof Path2D !== 'undefined' ? new Path2D(A_PATH) : null;
  var P_LADO = typeof Path2D !== 'undefined' ? new Path2D(LADO) : null;
  function dibujarTecla(ctx, x, y, d) {
    var s = d / 1000;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(500, 500, 500, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(500, 500, 436, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF9A00'; ctx.beginPath(); ctx.arc(500, 500, 421, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fill(P_A);
    ctx.fillStyle = '#FF9A00'; ctx.fillRect(150, CORTE[0], 700, CORTE[1] - CORTE[0]);
    ctx.restore();
  }
  /* Dibuja el logotipo completo (LADO + tecla) con alto de tecla d. Devuelve el ancho. */
  function dibujarLogo(ctx, x, y, d, color) {
    var s = d / TECLA_D;
    ctx.save(); ctx.translate(x, y - TECLA_Y * s); ctx.scale(s, s);
    ctx.fillStyle = color || '#141414'; ctx.fill(P_LADO);
    ctx.restore();
    dibujarTecla(ctx, x + TECLA_X * s, y, d);
    return LOGO_W * s;
  }
  function dibujarALinea(ctx, x, y, h, color, grosor) {   // la A de la tecla, dibujada en línea
    var s = h / 1000;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = color; ctx.lineWidth = grosor / s; ctx.stroke(P_A); ctx.restore();
  }
  window.LADOA_MARCA = { tecla: tecla, logo: logo, teclaSVG: teclaSVG, dibujarTecla: dibujarTecla, dibujarLogo: dibujarLogo,
    dibujarALinea: dibujarALinea, A_PATH: A_PATH, CORTE: CORTE, LOGO_W: LOGO_W, TECLA_D: TECLA_D };
})();

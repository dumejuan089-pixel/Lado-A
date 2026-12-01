'use strict';
/* Dólar y riesgo país en vivo: DolarApi.com y ArgentinaDatos, con caché de 60 segundos.
   La variación se calcula contra el último valor del día anterior. */
const fs = require('fs');
const path = require('path');
const cfg = require('./config');

const NOMBRES = { blue: 'Blue', oficial: 'Oficial', bolsa: 'MEP', contadoconliqui: 'CCL', tarjeta: 'Tarjeta', mayorista: 'Mayorista', cripto: 'Cripto' };
const ORDEN = ['blue', 'oficial', 'bolsa', 'contadoconliqui', 'tarjeta', 'mayorista', 'cripto'];
const REF = path.join(cfg.dirDatos, 'mercados-referencia.json');
const VIDA = 60 * 1000;
let cache = null, cacheT = 0, enCurso = null;

const num = v => (v === null || v === undefined || v === '' || isNaN(Number(v))) ? null : Number(v);
const hoyAR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
function leerRef() { try { return JSON.parse(fs.readFileSync(REF, 'utf8')); } catch { return {}; } }
function guardarRef(r) { try { fs.writeFileSync(REF, JSON.stringify(r)); } catch {} }

async function traer(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: 'application/json', 'User-Agent': 'LadoA-portal/1.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function actualizar() {
  const [d, rp] = await Promise.allSettled([traer(cfg.fuentes.dolar), traer(cfg.fuentes.riesgo)]);
  const prev = cache || {};
  let dolares = prev.dolares || [];
  if (d.status === 'fulfilled' && Array.isArray(d.value)) {
    dolares = d.value
      .filter(x => x && x.casa && (num(x.venta) !== null || num(x.compra) !== null))
      .map(x => ({ casa: x.casa, nombre: NOMBRES[x.casa] || x.nombre || x.casa, compra: num(x.compra), venta: num(x.venta), fecha: x.fechaActualizacion || null }))
      .sort((a, b) => (ORDEN.indexOf(a.casa) < 0 ? 99 : ORDEN.indexOf(a.casa)) - (ORDEN.indexOf(b.casa) < 0 ? 99 : ORDEN.indexOf(b.casa)));
  }
  let riesgo = prev.riesgoPais || null;
  if (rp.status === 'fulfilled' && rp.value && num(rp.value.valor) !== null) riesgo = { valor: num(rp.value.valor), fecha: rp.value.fecha || null };

  // Variación del día
  const hoy = hoyAR(), ref = leerRef(), valores = {};
  dolares.forEach(x => { if (x.venta !== null) valores[x.casa] = x.venta; });
  if (riesgo) valores.riesgo = riesgo.valor;
  if (ref.ultimoDia && ref.ultimoDia !== hoy) { ref.base = ref.ultimos; ref.baseDia = ref.ultimoDia; }
  if (Object.keys(valores).length) { ref.ultimos = valores; ref.ultimoDia = hoy; guardarRef(ref); }
  const base = ref.baseDia && ref.baseDia !== hoy ? ref.base || {} : {};
  const varPct = (k, v) => (base[k] && v !== null) ? Math.round((v - base[k]) / base[k] * 10000) / 100 : null;
  dolares.forEach(x => { x.variacion = varPct(x.casa, x.venta); });
  if (riesgo) riesgo.variacion = varPct('riesgo', riesgo.valor);

  const ok = d.status === 'fulfilled' || rp.status === 'fulfilled';
  cache = { dolares, riesgoPais: riesgo, actualizado: ok ? new Date().toISOString() : (prev.actualizado || null), desactualizado: !ok };
  cacheT = Date.now();
  return cache;
}

async function obtener() {
  if (cache && Date.now() - cacheT < VIDA) return cache;
  if (!enCurso) enCurso = actualizar().finally(() => { enCurso = null; });
  return enCurso;
}
module.exports = { obtener };

'use strict';
/* El tiempo en Río Grande, Ushuaia y Tolhuin (Open-Meteo, sin clave), con caché de 10 minutos */
const cfg = require('./config');

const CIUDADES = [
  { nombre: 'Río Grande', lat: -53.787, lon: -67.709 },
  { nombre: 'Ushuaia', lat: -54.807, lon: -68.304 },
  { nombre: 'Tolhuin', lat: -54.511, lon: -67.196 },
];
const CODIGOS = { 0: 'Despejado', 1: 'Mayormente despejado', 2: 'Parcialmente nublado', 3: 'Nublado', 45: 'Niebla', 48: 'Niebla',
  51: 'Llovizna', 53: 'Llovizna', 55: 'Llovizna', 56: 'Llovizna helada', 57: 'Llovizna helada', 61: 'Lluvia débil', 63: 'Lluvia', 65: 'Lluvia fuerte',
  66: 'Lluvia helada', 67: 'Lluvia helada', 71: 'Nevadas débiles', 73: 'Nieve', 75: 'Nevadas fuertes', 77: 'Granizo fino', 80: 'Chaparrones',
  81: 'Chaparrones', 82: 'Chaparrones fuertes', 85: 'Nevadas', 86: 'Nevadas fuertes', 95: 'Tormenta', 96: 'Tormenta con granizo', 99: 'Tormenta con granizo' };
let cache = null, cacheT = 0, enCurso = null;

async function uno(c) {
  const q = new URLSearchParams({ latitude: c.lat, longitude: c.lon, current: 'temperature_2m,wind_speed_10m,wind_gusts_10m,weather_code', timezone: 'America/Argentina/Ushuaia' });
  const r = await fetch(`${cfg.fuentes.clima}?${q}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const a = (await r.json()).current || {};
  return { ciudad: c.nombre, temp: a.temperature_2m ?? null, viento: a.wind_speed_10m ?? null, rafagas: a.wind_gusts_10m ?? null,
    codigo: a.weather_code ?? null, estado: CODIGOS[a.weather_code] || '' };
}
async function obtener() {
  if (cache && Date.now() - cacheT < 10 * 60 * 1000) return cache;
  if (!enCurso) enCurso = Promise.allSettled(CIUDADES.map(uno)).then(rs => {
    const ciudades = rs.map((r, i) => r.status === 'fulfilled' ? r.value : (cache && cache.ciudades[i]) || { ciudad: CIUDADES[i].nombre, temp: null });
    cache = { ciudades, actualizado: new Date().toISOString() }; cacheT = Date.now();
    return cache;
  }).finally(() => { enCurso = null; });
  return enCurso;
}
module.exports = { obtener, CIUDADES };

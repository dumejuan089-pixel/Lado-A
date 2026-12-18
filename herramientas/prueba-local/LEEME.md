# Copia de prueba del sitio en la compu

Sirve para armar placas y probar cambios sin tocar el sitio real.

1. Desde la raíz: `node web/scripts/armar-worker.js` y copiar `web/cloudflare/dist/worker.js` a esta carpeta.
2. Copiar `dev.vars.ejemplo` como `.dev.vars`.
3. En esta carpeta: `npx wrangler@4 dev --local --port 8787`
4. Abrir http://localhost:8787/redaccion (usuario `redaccion`, clave `clave-de-prueba-123`).
5. Para ver notas reales en la prueba: bajar `notas` del KV real con `python herramientas/kv.py get notas > notas.json`
   y cargarlas con `npx wrangler@4 kv key put --local --binding DATOS notas --path notas.json`.
6. Placas de una nota: `node herramientas/armar-placas.js backup/notas-armadas/<carpeta>/` (ver ejemplo en `backup/nota-YPF`).

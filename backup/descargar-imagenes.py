"""Baja todas las imágenes y videos del sitio a backup/subidas/ (las que figuran en backup/datos/imagenes.txt).
No necesita claves: las baja de la web pública. Las que ya están bajadas se saltean.
    python backup/descargar-imagenes.py
"""
import os, urllib.request, urllib.parse

AQUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(AQUI, 'subidas')
os.makedirs(DEST, exist_ok=True)
nombres = [l.strip() for l in open(os.path.join(AQUI, 'datos', 'imagenes.txt'), encoding='utf-8') if l.strip()]
ok = falla = 0
for i, n in enumerate(nombres, 1):
    ruta = os.path.join(DEST, n)
    if os.path.exists(ruta) and os.path.getsize(ruta) > 0:
        ok += 1
        continue
    try:
        req = urllib.request.Request('https://ladoanoticias.com.ar/subidas/' + urllib.parse.quote(n), headers={'User-Agent': 'ladoa-backup'})
        with urllib.request.urlopen(req, timeout=120) as r, open(ruta, 'wb') as f:
            f.write(r.read())
        ok += 1
    except Exception as e:
        falla += 1
        print('no se pudo:', n, e)
    if i % 50 == 0:
        print(i, '/', len(nombres), flush=True)
print('listo:', ok, 'bajadas,', falla, 'con error')

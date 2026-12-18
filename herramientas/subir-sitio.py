"""Sube el sitio (Worker ladoanoticias) a Cloudflare. SOLO con permiso explícito del dueño.

Pasos (desde la raíz del proyecto):
    node web/scripts/armar-worker.js          # arma web/cloudflare/dist/worker.js
    python herramientas/subir-sitio.py         # lo sube, repone los cron y verifica

Necesita CLOUDFLARE_API_TOKEN con permiso Workers Scripts: editar.
Los secretos (tokens de Meta, clave de Redacción) NO se tocan: metadata-worker.json pide conservarlos.
"""
import json, os, sys, uuid, urllib.request

CUENTA = 'da5ecb9bd808e34a91d9a36d17aab970'
SCRIPT = 'ladoanoticias'
BASE = f'https://api.cloudflare.com/client/v4/accounts/{CUENTA}/workers/scripts/{SCRIPT}'
AQUI = os.path.dirname(os.path.abspath(__file__))
WORKER = os.path.join(AQUI, '..', 'web', 'cloudflare', 'dist', 'worker.js')
CRON = [{'cron': '17 9 * * 1'}, {'cron': '*/5 * * * *'}]


def pedir(metodo, url, cuerpo=None, tipo=None):
    t = os.environ.get('CLOUDFLARE_API_TOKEN') or sys.exit('Falta CLOUDFLARE_API_TOKEN.')
    req = urllib.request.Request(url, data=cuerpo, method=metodo)
    req.add_header('Authorization', 'Bearer ' + t)
    if tipo:
        req.add_header('Content-Type', tipo)
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.loads(r.read())


meta = open(os.path.join(AQUI, 'metadata-worker.json'), 'rb').read()
assert b'"SITIO_CERRADO"' in meta
codigo = open(WORKER, 'rb').read()
lim = uuid.uuid4().hex
cuerpo = (f'--{lim}\r\nContent-Disposition: form-data; name="metadata"; filename="metadata.json"\r\nContent-Type: application/json\r\n\r\n'.encode() + meta +
          f'\r\n--{lim}\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\nContent-Type: application/javascript+module\r\n\r\n'.encode() + codigo +
          f'\r\n--{lim}--\r\n'.encode())
r = pedir('PUT', BASE, cuerpo, 'multipart/form-data; boundary=' + lim)
print('subido' if r['success'] else r['errors'])
r = pedir('PUT', BASE + '/schedules', json.dumps(CRON).encode(), 'application/json')
print('cron', [s['cron'] for s in r['result']['schedules']])
r = pedir('GET', BASE + '/settings')
nombres = sorted(b['name'] for b in r['result']['bindings'])
print(len(nombres), nombres)
faltan = {'DATOS', 'SESSION_SECRET', 'REDACCION_USUARIO', 'REDACCION_CLAVE', 'INSTAGRAM_TOKEN', 'INSTAGRAM_USER_ID'} - set(nombres)
if faltan:
    print('ATENCIÓN, faltan:', faltan)

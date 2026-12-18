"""Leer y escribir el KV del sitio (Cloudflare Workers KV) por la API de Cloudflare.

Necesita la variable de entorno CLOUDFLARE_API_TOKEN (token de API con permiso de
Workers KV Storage: editar). Nunca escribir el token en un archivo ni en el chat.

Uso desde Python:
    import sys; sys.path.insert(0, 'herramientas'); from kv import get, put, put_json, claves
    notas = get_json('notas')
Uso desde la consola:
    python herramientas/kv.py get notas > notas.json
    python herramientas/kv.py claves
"""
import json, os, sys, time, urllib.request, urllib.error, uuid, mimetypes

CUENTA = 'da5ecb9bd808e34a91d9a36d17aab970'
NAMESPACE = 'd1d954173ae34d218fcb0cfcd29c61e6'   # KV "DATOS" del Worker ladoanoticias
BASE = f'https://api.cloudflare.com/client/v4/accounts/{CUENTA}/storage/kv/namespaces/{NAMESPACE}'


def _token():
    t = os.environ.get('CLOUDFLARE_API_TOKEN')
    if not t:
        sys.exit('Falta la variable de entorno CLOUDFLARE_API_TOKEN.')
    return t


def _pedir(metodo, url, cuerpo=None, tipo=None):
    req = urllib.request.Request(url, data=cuerpo, method=metodo)
    req.add_header('Authorization', 'Bearer ' + _token())
    if tipo:
        req.add_header('Content-Type', tipo)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def get(clave):
    """Devuelve el valor (bytes) o None si no existe."""
    try:
        return _pedir('GET', BASE + '/values/' + urllib.parse.quote(clave, safe=''))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def get_json(clave):
    v = get(clave)
    return None if v is None else json.loads(v)


def put(clave, datos, metadata=None):
    """Guarda bytes. metadata: dict, por ejemplo {'tipo': 'image/jpeg'} para imágenes y videos."""
    limite = uuid.uuid4().hex
    partes = [f'--{limite}\r\nContent-Disposition: form-data; name="value"; filename="v"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode() + datos + b'\r\n']
    if metadata is not None:
        partes.append(f'--{limite}\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n{json.dumps(metadata)}\r\n'.encode())
    cuerpo = b''.join(partes) + f'--{limite}--\r\n'.encode()
    r = json.loads(_pedir('PUT', BASE + '/values/' + urllib.parse.quote(clave, safe=''), cuerpo, 'multipart/form-data; boundary=' + limite))
    if not r.get('success'):
        raise RuntimeError(r)


def put_json(clave, obj):
    put(clave, json.dumps(obj, ensure_ascii=False).encode())


def put_archivo(clave, ruta):
    """Sube una imagen o video como img:<nombre>; se ve en https://ladoanoticias.com.ar/subidas/<nombre>."""
    tipo = mimetypes.guess_type(ruta)[0] or 'application/octet-stream'
    put(clave, open(ruta, 'rb').read(), {'tipo': tipo})


def claves(prefijo=''):
    res, cursor = [], None
    while True:
        url = BASE + '/keys?limit=1000' + (f'&prefix={prefijo}' if prefijo else '') + (f'&cursor={cursor}' if cursor else '')
        r = json.loads(_pedir('GET', url))
        res += [k['name'] for k in r['result']]
        cursor = r.get('result_info', {}).get('cursor')
        if not cursor:
            return res


def esperar(clave, prueba, intentos=12):
    """El KV tarda hasta un minuto en mostrar los cambios: espera a que prueba(valor) sea verdadero."""
    for _ in range(intentos):
        v = get(clave)
        if v is not None and prueba(v):
            return True
        time.sleep(5)
    return False


if __name__ == '__main__':
    import urllib.parse
    if len(sys.argv) >= 3 and sys.argv[1] == 'get':
        sys.stdout.buffer.write(get(sys.argv[2]) or b'')
    elif len(sys.argv) >= 2 and sys.argv[1] == 'claves':
        print('\n'.join(claves(sys.argv[2] if len(sys.argv) > 2 else '')))
    else:
        print(__doc__)
else:
    import urllib.parse

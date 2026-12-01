# LADO A · Web y Redacción

Portal de noticias de LADO A y la **Redacción**: un panel con usuario y contraseña para armar la placa, escribir el copy y publicar en **Instagram**, **Facebook** y la **web** con un solo botón.

| Dirección | Qué es |
|---|---|
| `/` | Portada: dólar y riesgo país en vivo, Lado A / Lado B, teletipo de último momento, clima de las tres ciudades, Provinciales, Política y Economía Nacional, secciones y columnas de Río Grande, Ushuaia y Tolhuin. |
| `/redaccion` | Ingreso y panel para publicar. |
| `/nota/<id>` | Cada nota, con la vista previa lista para compartir en WhatsApp, Facebook y X. |

## 1. Probarlo en una computadora

Hace falta [Node.js](https://nodejs.org) 18 o más nuevo.

```bash
cd web
npm install
cp .env.example .env        # completá los datos (ver abajo)
npm start
```

Abrí `http://localhost:3000` (portada) y `http://localhost:3000/redaccion` (Redacción).

## 2. Usuarios de la Redacción

- **Rápido:** en `.env` completá `REDACCION_USUARIO` y `REDACCION_CLAVE`.
- **Recomendado:** un usuario por persona, con la contraseña guardada cifrada:

  ```bash
  npm run crear-usuario -- maria
  ```

Las sesiones duran 12 horas. Después de 8 intentos fallidos, el ingreso se bloquea 15 minutos.

## 3. Ponerlo en internet

Sirve cualquier servicio que corra Node.js: Render, Railway, Fly.io o un servidor propio. Para que todo funcione:

1. **Dirección con https** (tu dominio). Configurala en `PUBLIC_URL`. Instagram y Facebook descargan la placa desde ahí.
2. **Disco persistente** para la carpeta de datos (`DATA_DIR`). Ahí quedan las notas (`notas.json`), las imágenes (`subidas/`) y los usuarios (`usuarios.json`). Hacé copias de esa carpeta.
3. **`SESSION_SECRET`** con una frase larga y secreta.
4. Comando de inicio: `npm start`.

## 4. Conectar Instagram y Facebook

La publicación usa la API Graph de Meta (versión `v26.0`, configurable en `META_GRAPH_VERSION`).

1. La cuenta de Instagram tiene que ser **profesional** (empresa o creador) y estar **vinculada a la página de Facebook** de LADO A.
2. En [developers.facebook.com](https://developers.facebook.com) creá una app de tipo **Empresa** y sumá el producto de Instagram (API con inicio de sesión de Facebook). Quien la crea tiene que ser administrador de la página.
3. En el [Explorador de la API Graph](https://developers.facebook.com/tools/explorer/) generá un token de usuario con estos permisos:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`.
4. Pasalo a un token de larga duración (desde la herramienta de depuración de tokens de Meta). Con ese token pedí `GET /me/accounts`: ahí aparecen el **ID de la página** y su **token de página**. Un token de página sacado de un token largo no vence mientras no cambies la contraseña ni quites permisos.
5. Para obtener el ID de Instagram, pedí `GET /<ID-de-la-página>?fields=instagram_business_account`.
6. Completá `.env` y reiniciá el servidor:

   ```
   FACEBOOK_PAGE_ID=...
   FACEBOOK_PAGE_TOKEN=...
   INSTAGRAM_USER_ID=...
   ```

Al entrar a la Redacción, Instagram y Facebook figuran como **CONECTADO**.

**Cosas a tener en cuenta:**

- Si usás la app solo con tus propias cuentas (sos administrador de la app y de la página), en general alcanza con el modo desarrollo. Si Meta pide una revisión de la app, seguí sus pasos.
- Las placas en formato Historia (9:16) se publican en las historias de Instagram. Las de 4:5 y 1:1, en el feed.
- Meta pone un límite diario de publicaciones por API.
- Documentación oficial: [Publicación de contenido en Instagram](https://developers.facebook.com/docs/instagram-platform/content-publishing) · [Fotos de páginas](https://developers.facebook.com/docs/graph-api/reference/page/photos).

## 5. Datos en vivo

| Dato | Fuente | Se actualiza |
|---|---|---|
| Dólar (blue, oficial, MEP, CCL, tarjeta, mayorista, cripto) | [DolarApi.com](https://dolarapi.com) | cada 60 segundos |
| Riesgo país | [ArgentinaDatos](https://argentinadatos.com) | cada 60 segundos |
| Clima de Río Grande, Ushuaia y Tolhuin | [Open-Meteo](https://open-meteo.com) | cada 10 minutos |

El servidor guarda los datos en caché, para no pegarle a las fuentes en cada visita, y calcula la variación del día comparando con el último valor del día anterior. Si una fuente se cae, la barra sigue mostrando el último dato con la hora. Si abrís la portada sin el servidor, la página consulta las fuentes directamente.

## 6. Notas de ejemplo

Mientras no haya ninguna nota publicada, la portada muestra notas de ejemplo con un aviso arriba. **Cuando publicás la primera nota desde la Redacción, desaparecen solas.** Se configura en `public/index.html`, en `CONFIG.ejemplos`, con tres valores: `'auto'`, `'nunca'` o `'siempre'`.

En `CONFIG` también van los links de Instagram, Facebook y el canal de WhatsApp.

## 7. Generador sin conexión

`../placas/generador.html` es la misma Redacción empaquetada en un solo archivo: arma y descarga placas sin internet y sin iniciar sesión. Si cambiás el diseño, se vuelve a armar con:

```bash
npm run generador
```

## Estructura

```
web/
  server.js              servidor (Express)
  src/                   sesiones, notas, Meta, mercados y clima
  scripts/               crear usuarios y empaquetar el generador
  public/index.html      portada
  public/redaccion.html  Redacción
  public/assets/         motor de placas, marca, fuentes y notas de ejemplo
```

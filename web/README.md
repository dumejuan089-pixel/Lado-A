# LADO A · Web y Redacción

Portal de noticias de LADO A y la **Redacción**: un panel con usuario y contraseña para armar la placa, escribir el copy y publicar en **Instagram**, **Facebook** y la **web** con un solo botón.

| Dirección | Qué es |
|---|---|
| `/` | Portada: dólar y riesgo país en vivo, Lado A / Lado B, teletipo de último momento, columnas de Río Grande, Ushuaia y Tolhuin, las últimas noticias, el canal de WhatsApp y todas las noticias (por secciones o mezcladas). |
| `/redaccion` | Ingreso y panel para publicar. **No tiene ningún link en la web** (ver punto 2). |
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

## 2. Entrar a la Redacción

La portada no tiene ningún botón ni link a la Redacción: los lectores no la ven. Para entrar:

- **En la computadora:** escribí la dirección (`tu-sitio.com.ar/redaccion`) y guardala en favoritos.
- **En el celular:** abrí la dirección y elegí **«Agregar a pantalla de inicio»**. Queda un ícono con la tecla de LADO A que abre la Redacción como una app.
- **Para que nadie la adivine**, cambiá la dirección en `.env`. Por ejemplo, con `REDACCION_RUTA=sala-de-maquinas` se entra por `tu-sitio.com.ar/sala-de-maquinas` y `/redaccion` deja de existir.

La Redacción le pide a Google que no la muestre en las búsquedas, y sin usuario y contraseña no se puede publicar nada.

## 3. Usuarios de la Redacción

- **Rápido:** en `.env` completá `REDACCION_USUARIO` y `REDACCION_CLAVE`.
- **Recomendado:** un usuario por persona, con la contraseña guardada cifrada:

  ```bash
  npm run crear-usuario -- maria
  ```

Las sesiones duran 12 horas. Después de 8 intentos fallidos, el ingreso se bloquea 15 minutos.

## 4. Ponerlo en internet

Sirve cualquier servicio que corra Node.js: Render, Railway, Fly.io o un servidor propio. Para que todo funcione:

1. **Dirección con https** (tu dominio). Configurala en `PUBLIC_URL`. Instagram y Facebook descargan la placa desde ahí.
2. **Disco persistente** para la carpeta de datos (`DATA_DIR`). Ahí quedan las notas (`notas.json`), las imágenes (`subidas/`) y los usuarios (`usuarios.json`). Hacé copias de esa carpeta.
3. **`SESSION_SECRET`** con una frase larga y secreta.
4. Comando de inicio: `npm start`.

## 5. Conectar Instagram y Facebook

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
- **Carruseles:** con 2 a 10 páginas, Instagram recibe un carrusel y Facebook una sola publicación con todas las fotos. En formato Historia, cada página sale como una historia aparte, en orden.
- Meta pone un límite diario de publicaciones por API. Un carrusel cuenta como una sola publicación.
- Documentación oficial: [Publicación de contenido en Instagram](https://developers.facebook.com/docs/instagram-platform/content-publishing) · [Fotos de páginas](https://developers.facebook.com/docs/graph-api/reference/page/photos) · [Publicaciones de páginas](https://developers.facebook.com/docs/graph-api/reference/page/feed).

## 6. Datos en vivo

| Dato | Fuente | Se actualiza |
|---|---|---|
| Dólar (blue, oficial, MEP, CCL, tarjeta, mayorista, cripto) | [DolarApi.com](https://dolarapi.com) | cada 60 segundos |
| Riesgo país | [ArgentinaDatos](https://argentinadatos.com) | cada 60 segundos |
| Clima de Río Grande, Ushuaia y Tolhuin | [Open-Meteo](https://open-meteo.com) | cada 10 minutos |

El servidor guarda los datos en caché, para no pegarle a las fuentes en cada visita, y calcula la variación del día comparando con el último valor del día anterior. Si una fuente se cae, la barra sigue mostrando el último dato con la hora. Si abrís la portada sin el servidor, la página consulta las fuentes directamente.

## 7. Notas de ejemplo

Mientras no haya ninguna nota publicada, la portada muestra notas de ejemplo con un aviso arriba. **Cuando publicás la primera nota desde la Redacción, desaparecen solas.** Se configura en `public/index.html`, en `CONFIG.ejemplos`, con tres valores: `'auto'`, `'nunca'` o `'siempre'`.

En `CONFIG` también van los links de Instagram, Facebook y el canal de WhatsApp.

## 8. Noticias por secciones o mezcladas

Abajo de las ciudades, las últimas noticias y el canal de WhatsApp, la portada muestra **todas las noticias** de dos maneras. Cada lector elige con los botones **Por secciones** / **Mezcladas**, y la página recuerda su elección:

- **Por secciones:** Provinciales, Política y Economía Nacional, Cultura y Policiales.
- **Mezcladas:** sin secciones y al azar, como recortes pegados sobre la mesa. Cada visita trae otra mezcla; «Mezclar de nuevo» arma otra.

Lo que ve alguien que entra por primera vez se configura en `public/index.html`, en `CONFIG.orden`: `'secciones'` o `'azar'`.

## 9. Generador sin conexión

`../placas/generador.html` es la misma Redacción empaquetada en un solo archivo: arma y descarga placas y carruseles sin internet y sin iniciar sesión. En el celular, el botón de descargar abre el menú de compartir, para guardar las placas en la galería o mandarlas directo a Instagram. Si cambiás el diseño, se vuelve a armar con:

```bash
npm run generador
```

## 10. En Cloudflare (sin servidor propio)

La web y la Redacción también corren en **Cloudflare Workers**: las notas y las imágenes se guardan en Workers KV.

- `cloudflare/worker.js` es el servidor; `npm run worker` arma `cloudflare/dist/worker.js` con los archivos de la web adentro.
- Variables del Worker: `PUBLIC_URL`, `REDACCION_RUTA` (por ejemplo `red4ccion`) y `META_GRAPH_VERSION`, con el KV conectado como `DATOS`.
- Secretos (en Cloudflare → Workers → el proyecto → Configuración → Variables y secretos): `SESSION_SECRET`, `REDACCION_USUARIO`, `REDACCION_CLAVE` y, para las redes, `FACEBOOK_PAGE_ID`, `FACEBOOK_PAGE_TOKEN` e `INSTAGRAM_USER_ID`.
- En Cloudflare las imágenes viajan como archivos (no como texto), para no pasar el límite de procesamiento de los Workers.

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

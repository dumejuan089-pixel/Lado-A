# LADO A — instrucciones para Claude

Este es el proyecto de **LADO A**, medio de noticias de Tierra del Fuego AIAS (Río Grande, Ushuaia, Tolhuin).
Instagram **@ladoa.tdf** · web **https://ladoanoticias.com.ar** · WhatsApp del medio y de publicidad **+54 9 2964 67-0388**.

- Hablale al dueño en **castellano rioplatense, con voseo**, claro y corto. No es programador: explicá en criollo.
- Todo lo que se hizo hasta el 18/12/2026 está en `backup/historial-chat.md` (el chat anterior, solo mensajes).
  Si una pregunta es sobre algo que ya se hizo, buscalo ahí antes de responder.

## Reglas del medio (las puso el dueño; siempre)
1. **Mostrá antes de subir cualquier cosa.** Nada se publica, se carga en Redacción ni se sube a la web sin su OK.
2. **Nunca "según [otro medio]"** ni créditos a otros medios en ninguna nota. Solo se nombra un perfil si el dueño lo pide.
3. No publicar datos sin verificar. Si los medios no coinciden en un dato, se deja afuera. Cada dato con fuente confiable.
4. Subir cambios al sitio (deploy) **solo con permiso explícito** para esa subida.
5. Placas: **sin punto final**. Texto web: sin `**` y con espacio duro (NBSP) antes de `%`.
6. Marca de agua «Prensa LADO A» solo en fotos propias. No sacar marcas de agua de terceros. Fotos ajenas: «Foto: archivo».
7. Serie **Río Grande vintage**: solo el logo, sin «Prensa LADO A». En videos, **tapar la cara de nenes y docentes**.
8. «Cargala en Redacción pero no la subas» = guardarla como borrador (`web:false`, `borrador:{...}`), sin Instagram.
9. No usar la cuenta de Rodo. No borrar los duplicados de Cami sin permiso.
10. En espera: nota de nucleares. El carrusel de Sciurano no va a la web y no lleva FORJA en ningún lado.
11. Nunca pedir ni aceptar claves o tokens por el chat: se cargan en Cloudflare o en variables de entorno.

## Diseño (no cambiarlo sin que lo pida)
- Colores: naranja **#FF9A00**, negro **#141414**, blanco. Fondo de los videos vintage: #141414.
- Letras: títulos en **Courier Prime** (máquina de escribir, negrita); textos en **Inter**.
- Logos en `marca/`: `avatar-instagram.png` (redondo, foto de perfil), `tecla.png`, `tecla-plana.png`, `logo.png`, `logo-blanco.png`, guía en `guia-de-marca.png`.
- **Placas** de Instagram en 4:5 (1080 × 1350). El motor está en `web/public/assets/placas.js` (lo usa Redacción) y `placas/generador.html` (sin internet).
  - Plantillas (`tpl`): `noticia` (portada con foto arriba, etiqueta de sección naranja, título a máquina y bajada), `texto` (título + viñetas con barra naranja), `simple`, `dato`, `cita`, `urgente`.
  - Carrusel típico: 1 portada `noticia` + 2 a 4 páginas `texto` con 3 o 4 viñetas cortas. Flecha naranja abajo a la derecha si sigue.
  - Registro de todas las notas armadas (texto de cada placa): `backup/notas-armadas/*-pubs.json`. Usalas de modelo.
- **Copy** de Instagram/Facebook: emoji + título, una línea de contexto, viñetas con ➡️, hashtags al final (`#LadoA` + temas). Máximo 2200 caracteres.
- Secciones en uso: Provinciales, Nacional, Internacional, Política nacional, Economía, Sociedad, Deportes, Policiales, Cultura, Historias.
- Video vintage 4:5: video 4:3 escalado a 1080 × 810 en y=270, banda arriba (línea naranja Inter + frase Courier Prime blanca), logo blanco abajo centrado.

## Cómo está armado
- Código: este repositorio (GitHub `dumejuan089-pixel/Lado-A`, rama de trabajo **`ccr-d1c0140d-6t7a8o`**).
  - `web/public/index.html` portada y notas · `web/public/redaccion.html` panel de Redacción · `web/cloudflare/worker.js` servidor.
  - `agenda/armar-pdf.js` + `agenda/ejemplo.json` arman el PDF «Agenda LADO A».
- Sitio en **Cloudflare Workers**: Worker `ladoanoticias`, cuenta `da5ecb9bd808e34a91d9a36d17aab970`, KV `DATOS` (`d1d954173ae34d218fcb0cfcd29c61e6`).
  - Claves del KV: `notas` (lista, la más nueva primero), `banners` ({espacio: {img, url, alt}}), `img:<nombre>` (se ven en `/subidas/<nombre>`), `usuarios`.
  - Variables: PUBLIC_URL, REDACCION_RUTA (`red4ccion`), META_GRAPH_VERSION (`v26.0`), SITIO_CERRADO (`no`).
  - Secretos (solo en Cloudflare): SESSION_SECRET, REDACCION_USUARIO, REDACCION_CLAVE, INSTAGRAM_TOKEN, INSTAGRAM_USER_ID, FACEBOOK_PAGE_ID, FACEBOOK_PAGE_TOKEN.
  - Redacción: https://ladoanoticias.com.ar/red4ccion — publica en web, Instagram y Facebook, guarda borradores y programa.
- **Herramientas** (`herramientas/`), necesitan la variable de entorno `CLOUDFLARE_API_TOKEN` (token de API de Cloudflare con Workers Scripts: editar y Workers KV Storage: editar):
  - `kv.py`: leer y escribir el KV (`get_json('notas')`, `put_json`, `put_archivo('img:x.jpg', ruta)`, `esperar`).
  - `subir-sitio.py`: deploy del Worker (antes: `node web/scripts/armar-worker.js`). Repone los cron `17 9 * * 1` y `*/5 * * * *` y conserva los secretos.
  - `armar-placas.js`: arma las placas de una nota con el motor real (Playwright + copia local, ver `herramientas/prueba-local/LEEME.md`).
  - `texto-png.js`, `logo-png.js`: banda y logo para videos vintage.

## Cómo subir una nota (después del OK del dueño)
1. Armar `pubs.json` (titulo, bajada, cuerpo para la web, copy, pags) y las placas. Mostrárselas.
2. Subir cada placa como `img:<id>-placa-N.jpg` y la foto como `img:<id>-foto.jpg` (metadata `{"tipo":"image/jpeg"}`).
3. Agregar al principio de `notas`: `{id:"AAAAMMDD-xxxxxxxx", creada, autor, titulo, bajada, seccion, ciudad, copy, cuerpo, plantilla:"noticia", formato:"4:5", placa, placas:[...], foto, web:true, facebook:null, instagram:null}`.
   Borrador: `web:false` + `borrador:{cuando, por}`. Video: `video:"/subidas/<id>-video.mp4"` (menos de 25 MB).
4. Esperar a que el KV muestre el cambio (hasta 1 minuto). Instagram y Facebook los publica el dueño desde Redacción.

## Respaldo (`backup/`)
- `datos/notas.json`: las 153 notas del sitio al 18/12/2026. `datos/banners.json`. `datos/imagenes.txt`: lista de imágenes y videos.
- `subidas/`: copia de todas las imágenes y videos (se baja con `python backup/descargar-imagenes.py`; no va a GitHub).
- `nota-YPF/`: nota armada y **sin subir** (paquete explosivo en la torre de YPF), esperando OK.
- `agenda/tarea-agenda.txt`: instrucciones de la Agenda diaria (la tarea programada se borró a pedido).

## Pendientes al 18/12/2026
1. **Facebook**: la página LADO A ya está conectada a Redacción, pero el token cargado no sirve («token no válido»).
   - Falta: developers.facebook.com › app «Lado A Redacción» › Casos de uso › «Administrar todos los aspectos de tu página» › Personalizar › agregar `pages_manage_posts` y `pages_read_engagement`.
   - Después, en el Explorador de la API Graph: token con esos permisos + `pages_show_list` → ampliarlo en el depurador → `me/accounts` → `access_token` de LADO A (tipo Page, vence nunca).
   - Cargarlo en Cloudflare › ladoanoticias › Variables y secretos › `FACEBOOK_PAGE_TOKEN`.
   - En Redacción cada nota publicada tiene el botón azul «Publicar en Facebook»: el dueño quiere subir las de ayer y hoy.
2. **Nota de YPF**: en `backup/nota-YPF`, esperando OK.
3. **Video La Mendocina** (Río Grande vintage, cumple Matu 2006): listo, con caras tapadas, en `Escritorio\videograbadora Sony\_ladoa\ladoa-la-mendocina.mp4` (84 s, 64 MB). Falta que el dueño lo mire; para Redacción, comprimirlo a menos de 25 MB.
4. Río Grande vintage ya cargadas como borrador: Suma (foto) y la rotonda/Taikré (video).
5. Otros: actualizar la nota del Presupuesto cuando vote Diputados · CEPA · notas 30/31 sin foto · Desempleo del 3.er trimestre.

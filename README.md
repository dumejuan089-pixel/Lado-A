# LADO A · Sistema visual 2.0 (en blanco)

Rediseño de la gráfica de LADO A para Instagram y la web. Es la misma identidad (el naranja y la A con su corte) en un sistema blanco, más delicado y editorial: titulares en serif fina, mucho aire y el naranja usado con medida para que lo importante salte a la vista.

![Guía de marca](marca/guia-de-marca.png)

## La idea: el corte

La A de LADO A tiene un corte horizontal. En el sistema nuevo, ese corte es la firma de todo:

- **En las placas**, la foto va partida por una línea blanca, como la A, y sobre ese corte se apoya la pestaña naranja con la sección.
- **En el dato**, el número también lleva el corte, con un filete naranja adentro.
- **En la web**, las fotos se "cortan" al pasar el dedo o el mouse, y la A dibujada en línea fina acompaña las piezas especiales.
- Las palabras importantes van en *itálica naranja*.

## Qué hay en el repositorio

| Archivo | Para qué sirve |
|---|---|
| `placas/generador.html` | Generador de placas para Instagram. Funciona sin internet. |
| `placas/ejemplos/` | Una placa de muestra de cada plantilla y la placa anterior (`antes.jpg`) para comparar. |
| `web/index.html` | Portal de noticias (prototipo) en un solo archivo. |
| `marca/` | Logos en SVG y PNG, avatares de Instagram y guía de marca. |

## Generador de placas

1. Abrí `placas/generador.html` en Chrome o Samsung Internet (tablet, celular o computadora).
2. Elegí la plantilla:
   - **Noticia**: la nota del día, con la foto cortada y la pestaña de sección.
   - **Último momento**: con marco naranja, para que se vea urgente en el feed (con o sin foto).
   - **Cita**: comilla grande, la frase y quién la dijo (la foto, si hay, va en un círculo).
   - **Dato**: un número grande, cortado como la A.
   - **Texto**: las placas 2, 3, 4… de un carrusel (un guion al principio de la línea arma una viñeta).
3. Elegí el formato: Post 4:5, Cuadrado 1:1 o Historia 9:16.
4. Cargá la foto y arrastrala para encuadrarla (también podés pellizcar o usar el zoom). Cuidá que la línea blanca del corte no pase por una cara.
5. La foto puede ir **con marco blanco** o **a sangre** (de borde a borde).
6. Escribí el título. Lo que pongas `*entre asteriscos*` sale en itálica naranja (o subrayado en naranja, si elegís ese estilo).
7. Tocá **Descargar PNG**. Si el navegador lo permite, aparece también **Compartir**, que manda la placa directo a Instagram o WhatsApp.

Las placas se generan en el mismo dispositivo: no se sube nada a internet. El generador recuerda los últimos textos y opciones.

## Portal de noticias

`web/index.html` es una portada completa en blanco: cinta de último momento, nota principal con titular grande y foto cortada, lo más leído (A1 a A5, como los temas del lado A de un disco), secciones, placas de Instagram, opinión, canal de WhatsApp, buscador y lector de notas con barra de progreso. El modo oscuro existe, pero solo se activa si el lector toca el botón de la luna.

- **Las noticias son de ejemplo**, salvo la de la camioneta. Se editan en el bloque `NOTAS`, al principio del `<script>`.
- En `CONFIG` van la ciudad y los links de Instagram y del canal de WhatsApp.
- Las ilustraciones en línea fina son de reemplazo: cuando haya fotos, en cada nota se cambia `arte: '…'` por `img: 'foto.jpg'`.
- El texto que aparece al abrir una nota es una guía para redactar (copete, contexto, qué sigue).

Para publicarlo alcanza con cualquier hosting estático (GitHub Pages, Netlify, etc.). Para cargar notas todos los días hace falta un gestor de contenidos (por ejemplo WordPress) que use este diseño como base.

## Colores

| Nombre | Hex | Uso |
|---|---|---|
| Blanco | `#FFFFFF` | La base de todo. |
| Tinta | `#141414` | Titulares y textos. |
| Naranja A | `#FF9A00` | Pestañas, marcos, líneas y detalles. |
| Naranja tinta | `#F28A00` | Palabras destacadas en las placas (en la web, `#E07400`, que se lee mejor). |
| Papel | `#F6F5F2` | Fondos suaves. |
| Gris | `#77716A` | Fechas, créditos y datos secundarios. |

## Tipografías

- **Instrument Serif**: titulares (y su itálica para destacar).
- **Archivo**: etiquetas en mayúsculas espaciadas, textos y bajadas.
- **Newsreader**: lectura larga en la web.

Todas son gratuitas y se descargan de Google Fonts. Los archivos HTML ya las traen incluidas.

## Reglas de oro

1. Fondo blanco siempre: el aire también es diseño.
2. Destacá de 2 a 5 palabras en itálica naranja, nunca el título entero.
3. El corte blanco de la foto no pasa por una cara: encuadrá antes de descargar.
4. El naranja, con medida: pestaña, palabras destacadas y detalles.
5. La A no se estira ni se gira, y solo va en naranja, blanco o tinta.

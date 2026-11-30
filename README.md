# LADO A · Sistema visual 2.0

Rediseño de la gráfica de LADO A para Instagram y la web. La identidad no cambia (el naranja, el blanco y la A con su corte). Lo nuevo es un sistema que hace que cada publicación se reconozca como de LADO A.

![Guía de marca](marca/guia-de-marca.png)

## La idea: el corte

La A de LADO A tiene un corte horizontal. Ese corte es el motor de todo el sistema:

- En las placas es el **zócalo** naranja que cruza la imagen, con la sección y el logo.
- En la web es la **cinta de último momento** y el efecto que aparece al pasar el dedo por una nota.
- Todo lo inclinado (barras, marcadores, comillas) usa el **ángulo de la A: 21°**.

## Qué hay en el repositorio

| Archivo | Para qué sirve |
|---|---|
| `placas/generador.html` | Generador de placas para Instagram. Funciona sin internet. |
| `placas/ejemplos/` | Una placa de muestra de cada plantilla y la placa anterior (`antes.jpg`) para comparar. |
| `web/index.html` | Portal de noticias (prototipo) en un solo archivo. |
| `marca/` | Logos en SVG y PNG, avatar de Instagram y guía de marca. |

## Generador de placas

1. Abrí `placas/generador.html` en Chrome o Samsung Internet (tablet, celular o computadora).
2. Elegí la plantilla:
   - **Noticia**: la nota del día, con foto.
   - **Último momento**: lo urgente, aunque todavía no haya foto.
   - **Cita**: una frase textual con nombre y cargo.
   - **Dato**: un número que cuenta la historia.
   - **Texto**: las placas 2, 3, 4… de un carrusel (un guion al principio de la línea arma una viñeta).
3. Elegí el formato: Post 4:5, Cuadrado 1:1 o Historia 9:16.
4. Cargá la foto y arrastrala para encuadrarla (también podés pellizcar o usar el zoom).
5. Escribí el título. Lo que pongas `*entre asteriscos*` sale destacado en naranja.
6. Tocá **Descargar PNG**. Si el navegador lo permite, aparece también **Compartir**, que manda la placa directo a Instagram o WhatsApp.

Las placas se generan en el mismo dispositivo: no se sube nada a internet. El generador recuerda los últimos textos y opciones.

## Portal de noticias

`web/index.html` es una portada completa: cinta de último momento, nota principal, lo más leído (A1 a A5), secciones, placas de Instagram, opinión, canal de WhatsApp, buscador, modo oscuro y lector de notas con barra de progreso.

- **Las noticias son de ejemplo**, salvo la de la camioneta. Se editan en el bloque `NOTAS`, al principio del `<script>`.
- En `CONFIG` van la ciudad y los links de Instagram y del canal de WhatsApp.
- Las ilustraciones son de reemplazo: cuando haya fotos, en cada nota se cambia `arte: '…'` por `img: 'foto.jpg'`.
- El texto que aparece al abrir una nota es una guía para redactar (copete, contexto, qué sigue).

Para publicarlo alcanza con cualquier hosting estático (GitHub Pages, Netlify, etc.). Para cargar notas todos los días hace falta un gestor de contenidos (por ejemplo WordPress) que use este diseño como base.

## Colores

| Nombre | Hex | Uso |
|---|---|---|
| Naranja A | `#FF9A00` | El color de la marca: zócalos, placas urgentes, destacados. |
| Negro | `#0B0B0B` | Texto y paneles. |
| Crema | `#F4EFE6` | Fondos claros, placas de datos y la web. |
| Blanco | `#FFFFFF` | Titulares sobre foto. |
| Naranja texto | `#9E5200` | Solo para texto naranja sobre crema en la web (así se lee bien). |

## Tipografías

- **Archivo**: ExtraBold para titulares y Black Expanded para etiquetas y zócalos.
- **Newsreader**: itálica para citas y regular para leer notas largas.

Las dos son gratuitas (Google Fonts) y están en Canva. Los archivos HTML ya las traen incluidas.

## Reglas de oro

1. Sobre naranja, el texto va en negro. El blanco, solo en titulares grandes.
2. Destacá de 2 a 5 palabras por título, nunca el título entero.
3. La A no se estira, no se gira y solo va en naranja, blanco o negro.
4. Todo lo inclinado usa el ángulo de la A: barras, marcadores y comillas.
5. Una foto por placa, bien encuadrada y con crédito si no es propia.

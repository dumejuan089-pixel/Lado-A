# LADO A · Sistema visual 3.0 (escrito a máquina)

LADO A, medio de Tierra del Fuego AIAS: marca nueva, placas para Instagram y Facebook, y una web con Redacción propia para publicar en las redes con un solo botón.

![Guía de marca](marca/guia-de-marca.png)

## La idea

- **El logo es la tecla A de una máquina de escribir.** El contorno negro es el aro de la tecla; adentro, la A conserva el corte de siempre.
- **Los títulos se escriben a máquina**, con Courier Prime, y van de un solo color. En la web, el resto de los textos va en palo seco (Inter), para leer cómodo.
- **La foto lleva el corte de la A:** una línea blanca la parte en dos, y sobre ese corte se apoya la pestaña naranja con la sección.

## Qué hay en el repositorio

| Carpeta | Para qué sirve |
|---|---|
| `marca/` | Tecla, logotipo, avatar de Instagram (SVG y PNG) y guía de marca. |
| `placas/generador.html` | Generador de placas en un solo archivo. Funciona sin internet. |
| `placas/ejemplos/` | Una placa de cada plantilla, un carrusel de ejemplo (`09-carrusel.png`) y la placa anterior (`antes.jpg`) para comparar. |
| `agenda/` | La agenda diaria en PDF: lo que va a pasar hoy, mañana y los próximos días, con fuente y estado. |
| `web/` | Portal de noticias + Redacción (iniciar sesión, armar la placa, escribir el copy y publicar en Instagram, Facebook y la web). **Instalación y conexión con Meta: [web/README.md](web/README.md).** |

## La portada

- **Barra fija con el dólar y el riesgo país en vivo**, siempre visible arriba.
- **Lado A / Lado B:** la página se da vuelta como un disco. El Lado A trae las noticias; el Lado B, historias, opinión y agenda.
- **Teletipo de último momento:** los títulos se escriben letra por letra.
- **El clima de Río Grande, Ushuaia y Tolhuin**, con el viento.
- El Lado A, en este orden:
  1. **Las columnas de Río Grande, Ushuaia y Tolhuin**, con sus cuadraditos.
  2. **Las últimas noticias** y lo más leído (A1 a A5).
  3. **El canal de WhatsApp.**
  4. **Todas las noticias**, de dos maneras:
     - **Por secciones:** Provinciales, Política y Economía Nacional, Cultura y Policiales. Deportes y Sociedad van con las noticias generales.
     - **Mezcladas:** sin secciones, al azar, como recortes pegados sobre la mesa de la redacción. Cada visita trae otra mezcla y el botón «Mezclar de nuevo» las vuelve a acomodar.
- Lector de notas con barra de progreso, buscador y enlaces que se comparten con vista previa. Si la nota salió como carrusel, abajo se ven todas sus placas.
- **La Redacción no aparece en la web:** no hay ningún botón para entrar. Se entra escribiendo su dirección (ver [web/README.md](web/README.md#2-entrar-a-la-redacción)).


## Las placas

Seis plantillas en formato post 4:5, cuadrado 1:1 e historia 9:16:

- **Noticia:** foto cortada y pestaña de sección.
- **Último momento:** marco naranja.
- **Cita**
- **Dato:** un número grande y qué significa.
- **Texto:** título y viñetas.
- **Simple:** solo LADO A y el texto. La foto es opcional.

**Carruseles de hasta 10 páginas:** cada página lleva su propia plantilla y su foto. Por ejemplo, la 1 un Dato, la 2 una Cita y la 3 una Simple. El número de página y el «Deslizá» se ponen solos. Si elegís varias fotos juntas, cada una suma una página.

![Carrusel de ejemplo](placas/ejemplos/09-carrusel.png)

## Colores y letra

| Nombre | Hex | Uso |
|---|---|---|
| Blanco | `#FFFFFF` | La hoja. |
| Tinta | `#141414` | Títulos y textos. |
| Naranja | `#FF9A00` | Tecla, pestañas, marcos y detalles. |
| Naranja chico | `#B35C00` | Rótulos chicos en naranja (se leen mejor). |
| Papel | `#F6F5F2` | Fondos suaves. |

Dos letras, las dos gratuitas (licencia OFL):

- **Courier Prime** (máquina de escribir): los títulos, en la web y en las placas.
- **Inter** (palo seco): los textos de la web (bajadas, notas, menú, fechas y cotizaciones) y las bajadas de las placas.

## Reglas de oro

1. Los títulos van de un solo color: tinta sobre blanco.
2. Los títulos, con Courier Prime; los textos y las bajadas, con Inter.
3. La tecla no se estira, no se gira ni cambia de colores.
4. El corte blanco de la foto no pasa por una cara.
5. El naranja, con medida: tecla, pestañas, marcos y detalles.

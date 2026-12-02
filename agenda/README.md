# LADO A · Agenda diaria en PDF

Todos los días a las 10 de la mañana (hora de Tierra del Fuego) llega al chat de Claude un PDF con **lo que va a pasar**: hoy, mañana y los próximos días, en el mundo, el país, la provincia y las tres ciudades.

## Qué trae cada edición

- **Lo más importante:** tres o cuatro líneas para arrancar el día.
- **Hoy**, **Mañana** y **Próximos días**, con la hora (de Argentina), el nivel (Internacional, Nacional, Economía, Provincial, Río Grande, Ushuaia, Tolhuin, Deportes), qué pasa y por qué importa.
- **El mundo:** cuatro o cinco temas internacionales (siempre inteligencia artificial, España y América Latina), cada uno con tres puntos que explican qué pasa y por qué.
- **Sin fecha confirmada:** temas que van a pasar, pero todavía sin día.
- **Notas de esta edición:** las fuentes que no respondieron o lo que no se pudo confirmar.

Cada hecho tiene su **fuente** (con link) y una marca:

| Marca | Qué quiere decir |
|---|---|
| Confirmado | Hay convocatoria o un calendario oficial (por ejemplo, el del INDEC o el del Tesoro). |
| Previsto | Está anunciado, pero puede cambiar. |
| A confirmar | Lo publicó un medio y todavía no hay confirmación oficial, o las fechas no coinciden. |

La agenda se arma con fuentes públicas y búsqueda en internet: **verificá antes de publicar**.

## Cómo se arma

```bash
node agenda/armar-pdf.js datos.json agenda.pdf
```

- `datos.json` sigue el formato de [`ejemplo.json`](ejemplo.json): `fecha` (AAAA-MM-DD), `edicion` (hora), `destacados`, `secciones` (cada una con `titulo`, `subtitulo` e `items`) y `notas`.
- Cada hecho (`items`) lleva `titulo`, `estado` (`confirmado`, `previsto` o `a_confirmar`) y al menos una fuente (`fuentes: [{ nombre, url }]`). Además puede llevar `hora`, `dia`, `nivel` y `detalle`. Los temas de «El mundo» llevan `puntos` (una lista de tres) y van sin `estado`.
- Si falta algo, el script avisa qué y no arma el PDF.
- Usa la letra y el logo de LADO A (`web/public/assets`) y necesita Playwright con Chromium.

# Mapas Elecciones · Versión 2.0

Estructura lista para GitHub Pages.

## Cómo publicar

Subí **el contenido de esta carpeta** al repositorio, no la carpeta entera dentro de otra carpeta.

La raíz del repositorio debe quedar así:

```text
index.html
css/estilos.css
js/app.js
js/datos_elecciones.js
js/manifest.js
svg/argentina.svg
svg/buenos-aires.svg
...
```

Luego activá GitHub Pages en:

Settings → Pages → Deploy from a branch → main → /(root)

## URLs

- Mapa nacional: `index.html`
- Buenos Aires: `index.html?provincia=buenos-aires`
- Córdoba: `index.html?provincia=cordoba`
- Misiones: `index.html?provincia=misiones`

## Cambios realizados

- Se eliminó la navegación entre muchos HTML con nombres inconsistentes.
- Se normalizaron los mapas a archivos SVG dentro de `/svg`.
- Se creó un único visor `index.html`.
- Se agregó selector de provincia.
- Se corrigió la exposición de `DATOS_ELECTORALES` en `window`.
- Se reemplazaron enlaces internos del mapa nacional por URLs con `?provincia=...`.


## Nota importante para probar localmente

Los mapas SVG se cargan con `fetch()`. Por seguridad, muchos navegadores bloquean `fetch()` si abrís el `index.html` con doble clic (`file://`). Para probarlo en tu PC, usá un servidor local o subilo a GitHub Pages.

Ejemplo con Python:

```bash
python -m http.server 8000
```

Luego abrí:

```text
http://localhost:8000
```

## Actualización de datos

- Datos actualizados desde `02_Escuelas (1).xlsx`.
- Fiscales necesarios = cantidad de mesas.
- Fiscales recomendados = mesas + 30%, redondeado hacia arriba.
- Departamentos sin escuelas en el Excel fuente: Santiago del Estero / Juan Felipe Ibarra y Tierra del Fuego / Tolhuin.

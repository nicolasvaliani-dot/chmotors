# CH MOTORS

Repositorio del proyecto CH MOTORS.

Todavía estamos definiendo qué vamos a construir. Acá se va a ir guardando todo el trabajo del proyecto.

## Página web

- `index.html`, `css/`, `js/`: la página (sitio estático).
- `data/autos.json`: autos de la portada (`vitrina`) y `vendidos`. Cada auto de la vitrina lleva `imagen` (recorte sin fondo en `assets/autos/`), `proporcion` (ancho/alto de esa imagen), `luces` (lista de [x, y, tamaño, demora] en fracciones de la imagen, para que se prendan al llegar) y opcional `abierto`: una foto del mismo auto, desde el mismo ángulo, con capot/puertas abiertas, que aparece sola unos segundos.
- `js/config.js`: WhatsApp, Instagram, dirección y link a Motordil.
- `assets/fotos/`: fotos originales usadas en servicios y banner.
- `js/vendor/lenis.min.js`: scroll suave (Lenis, licencia MIT).

# Desplaze Fibra Óptica

Aplicación web para planificar redes de fibra: mapa, hilos, cajas NAP, materiales y potencia por cliente.
Son páginas estáticas, sin compilación. Los datos están en su propio proyecto de Supabase.

## Archivos (`acceso/`)
- `index.html` y `js/panel.js`: acceso y lista de desplazes.
- `mapa-fibra.html` y `js/editor.js`: mapa, herramientas y panel.
- `mod-user.html` y `js/cuenta.js`: foto, nombre y contraseña.
- `js/red.js`: reglas de la red (hilos, puertos, rutas por postes, potencia, materiales).
- `js/mapa.js`: mapa base. `js/comun.js`: sesión y piezas compartidas. `js/config.js`: configuración.
- `olt-catalogo.js`: modelos de OLT y su potencia de salida de referencia.
- `mis-desplazes.html` y `simulacion.html`: solo redirigen a las pantallas nuevas.

## Activar Google Maps
1. En Google Cloud, active la facturación, **Maps JavaScript API** y **Geocoding API**.
2. Cree una clave y restrínjala al sitio `https://conectategt.online/*` y a esas dos API.
3. Ponga un límite diario de uso, para evitar cobros inesperados.
4. Escriba la clave en `GOOGLE`, dentro de `js/config.js`.

La clave es visible en la página: la protege la restricción por sitio, no el secreto.
Sin clave, o si Google la rechaza, el mapa usa imágenes de Esri y OpenStreetMap.

Al cambiar un archivo, suba el número `?v=` en los HTML.

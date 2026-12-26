# Informes técnicos · Conéctate

Aplicación web para crear informes de cableado estructurado, redes y configuración de equipos, y entregarlos en PDF.
Dirección al publicarse: `https://conectategt.online/informes/`

## Uso
1. En **Mi empresa**, completa NIT y dirección (una sola vez por dispositivo).
2. Elige el tipo de informe. Cada plantilla activa sus secciones; puedes marcar o quitar otras en el menú.
3. Llena los datos. Se guardan automáticamente.
4. Abre **Vista previa**, resuelve los pendientes, marca el informe como final y pulsa **Guardar PDF**.

## Dónde quedan los datos
Solo en el navegador del dispositivo (IndexedDB). No hay servidor ni inicio de sesión, y los informes no pasan a otros equipos por sí solos.
Usa **Copia** o **Copia de todos** para respaldarlos e **Importar copia** para abrirlos en otro dispositivo.
Las copias `.json` contienen datos del cliente y el texto completo de las configuraciones, contraseñas incluidas: guárdalas en un lugar seguro y no las subas a este repositorio.

## Archivos
- `js/datos.js`: secciones, columnas, normas y plantillas. Es el archivo que se edita para personalizar.
- `js/informe.js`: arma el documento, la revisión previa y la numeración de páginas.
- `js/app.js`: pantallas y edición.
- `js/almacen.js`: guardado local.
- `css/informe.css`: diseño del PDF. `css/app.css`: diseño de la aplicación.

La numeración de páginas del PDF requiere Chrome o Edge 131 o posterior.

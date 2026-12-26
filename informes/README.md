# Informes técnicos · Conéctate

Aplicación web para crear informes de cableado, redes, configuración de equipos, instalaciones eléctricas, inversores y proyectos de inversión, con mapas de red, y entregarlos en PDF.
Dirección al publicarse: `https://conectategt.online/informes/`

## Uso
1. En **Mi empresa**, completa NIT y dirección (una sola vez por dispositivo).
2. Elige el tipo de informe. Cada plantilla activa sus secciones; puedes marcar o quitar otras en el menú.
3. Llena los datos. Se guardan automáticamente.
4. Abre **Vista previa**, resuelve los pendientes, marca el informe como final y pulsa **Guardar PDF**.

## Mapas de red
- En **Equipos instalados**, escribe el nombre de cada equipo y a cuál está conectado; luego, en **Mapas de red**, pulsa **Generar desde equipos**.
- Si «Conectado a» está vacío, la aplicación sugiere una conexión según el tipo de equipo. Hay que revisarla y confirmarla.
- **Poner plano de fondo** permite ubicar puntos o equipos sobre un plano en imagen.
- Los diagramas de energía son esquemas generales: no sustituyen un diagrama unifilar ni un plano firmado.

## Dónde quedan los datos
- **Sin cuenta:** solo en el navegador del dispositivo (IndexedDB).
- **Con cuenta** (la misma de SICAP): se guardan en el dispositivo y se sincronizan con Supabase. Funciona sin internet y sube los cambios al recuperar la conexión.
- Cada usuario ve solo sus informes. Fotos, planos y firmas van a un almacenamiento privado.
- Si dos dispositivos editan el mismo informe, se conservan ambas versiones; una queda marcada como «(copia)».
- Al cerrar sesión se quitan del dispositivo los informes de la cuenta.

El texto completo de las configuraciones, contraseñas incluidas, se guarda en la nube y en las copias `.json`; solo se oculta en el PDF. Evita pegar claves reales y no subas las copias a este repositorio.

## Preparar Supabase (una sola vez)
Ya se aplicó en `calculadora-login`. Estos pasos solo hacen falta si se cambia de proyecto.
El plan gratuito pausa los proyectos sin uso; si la aplicación deja de sincronizar, revisa en el panel de Supabase si hay que reactivarlo.

1. En el proyecto `calculadora-login`, abre **SQL Editor**, pega todo `supabase.sql` y ejecútalo. Debe mostrar `rls_enabled = true` en las dos tablas.
2. En **Authentication > URL Configuration**, confirma que `https://conectategt.online/**` esté en Redirect URLs.

## Archivos
- `js/datos.js`: secciones, columnas, normas y plantillas. Es el archivo que se edita para personalizar.
- `js/informe.js`: arma el documento, la revisión previa y la numeración de páginas.
- `js/mapa.js`: íconos, orden automático y dibujo de los mapas.
- `js/app.js`: pantallas y edición.
- `js/almacen.js`: guardado local.
- `js/nube.js`: cuenta y sincronización. `config.js`: URL y clave publicable. `supabase.sql`: tablas y permisos.
- `css/informe.css`: diseño del PDF. `css/app.css`: diseño de la aplicación.

La numeración de páginas del PDF requiere Chrome o Edge 131 o posterior.

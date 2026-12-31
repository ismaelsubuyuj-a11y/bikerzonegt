# Informes técnicos · Conéctate

Aplicación web para crear informes de cableado, redes, configuración de equipos, instalaciones eléctricas, inversores y proyectos de inversión, con mapas de red, y entregarlos en PDF.
Dirección al publicarse: `https://conectategt.online/informes/`

## Uso
Sin iniciar sesión solo se ve la presentación. Con cuenta:
1. Elige el tipo de informe, o **Presupuesto**.
2. **Datos:** cliente, trabajo, lugar y fechas. Dependencia, NOG y lo demás están en «Más opciones».
3. **Trabajo:** abre cada apartado y llena lo que necesites. El botón de cámara de cada fila agrega sus fotos (en teléfono y tableta pregunta si tomar la foto o elegirla de la galería), que pasan solas al registro fotográfico; «Agregar otro apartado» muestra el resto.
4. **Cierre:** fotos, conclusiones y firmas. El resumen se escribe solo si se deja vacío.
5. **Entregar:** revisa los avisos y descarga el PDF.

Los datos de la empresa y los respaldos están en **Mi cuenta**.

## Ordenamiento y patch panel
- **Presupuesto**: cotización con numeración propia (PRE-AÑO-001), datos del cliente, foto por renglón, descuento, IVA, condiciones y firma de aceptación, también desde el enlace compartido.
- **Ordenamiento de rack**: una tarjeta por área (rack, patch panel, canaletas…) con fotos de antes y después. En el informe salen lado a lado dentro del mismo apartado.
- **Etiquetado de cables**: una fila por cable con su etiqueta, de qué equipo y puerto sale y a dónde llega. Se pueden crear 24 a la vez desde un switch o traerlos de Puntos de red. El mapa muestra cada destino con su etiqueta; los cables que van al mismo lugar se agrupan.
- **Patch panel**: opcional, por cable. En el mapa va entre el switch y las oficinas.
- **Armar la red**: en Equipos instalados, crea de una vez router del proveedor, switch principal (con el puerto de la WAN), NVR y servidor de telefonía.
- **Puntos sin identificar**: una tarjeta por caso (por ejemplo, un cable que alimenta tres puntos) con motivo, foto y explicación. El mapa marca cuántos puntos se identificaron de ese cable.
- **IP**: opcional en equipos y cables; si se escribe, sale en el mapa y se avisa si está repetida.
- **Telefonía**: los cables con uso «Telefonía» salen en otro color, con su propio patch panel si lo hay. El dibujo del panel se arma solo, hasta 96 puertos.

## Mapas de red
- El mapa se dibuja solo al llenar **Equipos instalados**, **Cámaras de seguridad**, inversores, paneles o baterías. «Agregar equipo» abre la librería de íconos con buscador.
- «Conectado a» define la conexión. Si está vacío, la aplicación sugiere una según el tipo de equipo; hay que revisarla y confirmarla.
- Con más de 8 cámaras en un mismo grabador, se dibujan como un grupo.
- Si mueves un equipo a mano, se respeta tu acomodo; **Ordenar** vuelve al automático.
- **Poner plano de fondo** permite ubicar puntos o equipos sobre un plano en imagen.
- Los diagramas de energía son esquemas generales: no sustituyen un diagrama unifilar ni un plano firmado.

## Dónde quedan los datos
- El inicio de sesión es obligatorio (la misma cuenta de SICAP).
- Se guardan en el dispositivo y se sincronizan con Supabase. Si se va la señal, se puede seguir y los cambios suben al volver la conexión.
- Cada usuario ve solo sus informes. Fotos, planos y firmas van a un almacenamiento privado.
- Si dos dispositivos editan el mismo informe, se conservan ambas versiones; una queda marcada como «(copia)».
- Al cerrar sesión se quitan del dispositivo los informes de la cuenta.

El texto completo de las configuraciones, contraseñas incluidas, se guarda en la nube y en las copias `.json`; solo se oculta en el PDF. Evita pegar claves reales y no subas las copias a este repositorio.

## Compartir vista previa
- En **Entregar** o en el menú de cada informe, **Compartir vista previa** crea un enlace de solo lectura (`vista.html#código`) que vence en 7, 15 o 30 días, con PIN opcional.
- Al enlace se publica una copia aparte, sin firmas ni las contraseñas que se reconocen, y se actualiza después de cada guardado en la nube. El original nunca se expone.
- Las observaciones y el visto bueno llegan dentro del informe. El visto bueno no sustituye la firma de recibido.
- **Firma de recibido**: si se activa, el informe pasa a Final y quien abre el enlace puede firmarlo. La firma queda ligada al contenido exacto que se mostró: si el informe cambia, se avisa y hay que firmar de nuevo. **Poner en el informe** la coloca en «Recibe conforme» con fecha y hora.
- El visitante no toca las tablas: entra por la función `vista-informe`, que valida código, vencimiento y PIN (5 intentos, 15 minutos de bloqueo).

## Preparar Supabase (una sola vez)
Ya se aplicó en `calculadora-login`. Estos pasos solo hacen falta si se cambia de proyecto.
El plan gratuito pausa los proyectos sin uso; si la aplicación deja de sincronizar, revisa en el panel de Supabase si hay que reactivarlo.

1. En el proyecto `calculadora-login`, abre **SQL Editor**, pega todo `supabase.sql` y ejecútalo. Debe mostrar `rls_enabled = true` en las dos tablas.
2. En **Authentication > URL Configuration**, confirma que `https://conectategt.online/**` esté en Redirect URLs.

## Archivos
Al publicar cambios en `js/` o `css/`, aumenta el número `?v=` en `index.html` para que los navegadores no mezclen versiones.

- `js/datos.js`: secciones, columnas, normas y plantillas. Es el archivo que se edita para personalizar.
- `js/informe.js`: arma el documento, la revisión previa y la numeración de páginas.
- `js/mapa.js`: orden automático, sincronización con las tablas y dibujo de los mapas. `js/iconos.js`: librería de íconos (Tabler Icons, licencia MIT).
- `js/app.js`: pantallas y edición. `js/portada.js`: presentación pública y pantallas de acceso. `js/envivo.js`: diagrama animado del inicio.
- `js/almacen.js`: guardado local. El almacén `indice` tiene los datos breves de cada informe para mostrar la lista sin leer fotos.
- `js/cuenta.js`: «Mi cuenta» (perfil, foto, empresa, contraseña, sesiones). La foto va al almacenamiento privado, carpeta `perfil`.
- `privacidad.html`: aviso de privacidad y cookies. Si cambia algo importante, actualiza su fecha y `VIGENTE` en `js/app.js` para que el aviso vuelva a mostrarse.
- `fonts/`: tipografía Inter (licencia OFL).
- `js/nube.js`: cuenta y sincronización. `config.js`: URL y clave publicable. `supabase.sql`: tablas y permisos.
- `js/compartir.js`: copia depurada, ventana para compartir y observaciones. `vista.html`, `js/vista.js`, `css/vista.css`: página del visitante. `vista-informe.ts`: función de Supabase (desplegar sin verificación de JWT).
- `css/informe.css`: diseño del PDF. `css/app.css`: diseño de la aplicación.

La numeración de páginas del PDF requiere Chrome o Edge 131 o posterior.

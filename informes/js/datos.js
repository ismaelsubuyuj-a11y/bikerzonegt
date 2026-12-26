/* Definición de secciones, tablas y plantillas. Para agregar un campo o una
   sección basta con editar este archivo: el editor y el informe se adaptan. */
window.DATOS = (function () {
  const RES = ['Pendiente', 'Pasa', 'Falla'];
  const T = (k, l, w) => ({ k, l, w });
  const N = (k, l, w) => ({ k, l, w, num: true });
  const S = (k, l, op, w) => ({ k, l, op, w });

  const SECCIONES = [
    { id: 'general', t: 'Datos generales', tipo: 'general', fija: true },
    { id: 'resumen', t: 'Resumen ejecutivo', tipo: 'texto', ayuda: 'Lo que el cliente debe saber en un minuto: qué se hizo, cómo quedó y qué falta.' },
    { id: 'alcance', t: 'Objetivo y alcance', tipo: 'texto', ayuda: 'Qué se contrató y qué queda fuera de este trabajo.' },
    { id: 'normas', t: 'Normas de referencia', tipo: 'normas', ayuda: 'Marca solo las que realmente se aplicaron en el trabajo.' },
    { id: 'actividades', t: 'Actividades realizadas', tipo: 'tabla', fila: 'actividad', cols: [T('fecha', 'Fecha', 14), T('act', 'Actividad', 50), T('area', 'Área', 20), S('estado', 'Estado', ['Completada', 'En proceso', 'Pendiente'], 16)] },
    { id: 'puntos', t: 'Puntos de red', tipo: 'tabla', fila: 'punto', generador: true, ayuda: 'El enlace permanente horizontal no debe pasar de 90 m; los que lo superen se señalan en la revisión.', cols: [T('id', 'Punto', 11), T('ubi', 'Ubicación', 25), T('panel', 'Panel / puerto', 16), S('cat', 'Categoría', ['Cat 5e', 'Cat 6', 'Cat 6A', 'Cat 7', 'Cat 8'], 12), N('long', 'Long. (m)', 10), S('res', 'Resultado', RES, 12), T('obs', 'Observación', 14)] },
    { id: 'fibra', t: 'Enlaces de fibra óptica', tipo: 'tabla', fila: 'enlace', ayuda: 'Al escribir pérdida y límite, el resultado se calcula solo.', cols: [T('id', 'Enlace', 11), T('ori', 'Origen', 17), T('des', 'Destino', 17), S('tipo', 'Fibra', ['OS2', 'OM3', 'OM4', 'OM5', 'G.652D', 'G.657A'], 11), N('long', 'Long. (m)', 11), N('perd', 'Pérdida (dB)', 11), N('lim', 'Límite (dB)', 10), S('res', 'Resultado', RES, 12)] },
    { id: 'equipos', t: 'Equipos instalados', tipo: 'tabla', fila: 'equipo', cols: [T('tipo', 'Equipo', 16), T('mod', 'Marca y modelo', 24), T('serie', 'Serie / MAC', 20), T('ubi', 'Ubicación', 18), T('ip', 'IP de gestión', 12), T('fw', 'Firmware', 10)] },
    { id: 'vlans', t: 'VLAN y direccionamiento IP', tipo: 'tabla', fila: 'red', cols: [T('vid', 'VLAN', 8), T('nom', 'Nombre', 18), T('red', 'Subred', 20), T('gw', 'Puerta de enlace', 18), T('dhcp', 'Rango DHCP', 20), T('uso', 'Uso', 16)] },
    { id: 'wifi', t: 'Redes inalámbricas', tipo: 'tabla', fila: 'red Wi-Fi', ayuda: 'No escribas contraseñas aquí; entrégalas por un medio aparte.', cols: [T('ssid', 'SSID', 24), S('banda', 'Banda', ['2.4 GHz', '5 GHz', '6 GHz', '2.4 / 5 GHz', '2.4 / 5 / 6 GHz'], 18), S('seg', 'Seguridad', ['WPA2-Personal', 'WPA3-Personal', 'WPA2/WPA3', 'WPA2-Enterprise', 'WPA3-Enterprise', 'Abierta con portal'], 22), T('vlan', 'VLAN', 10), T('uso', 'Uso', 26)] },
    { id: 'configs', t: 'Configuraciones aplicadas', tipo: 'configs' },
    { id: 'pruebas', t: 'Pruebas y verificación', tipo: 'tabla', fila: 'prueba', cols: [T('pru', 'Prueba', 28), T('her', 'Herramienta', 18), T('esp', 'Esperado', 18), T('obt', 'Obtenido', 22), S('res', 'Resultado', RES, 14)] },
    { id: 'hallazgos', t: 'Hallazgos', tipo: 'hallazgos' },
    { id: 'materiales', t: 'Materiales utilizados', tipo: 'tabla', fila: 'material', cols: [T('desc', 'Descripción', 50), T('marca', 'Marca', 20), N('cant', 'Cantidad', 15), T('uni', 'Unidad', 15)] },
    { id: 'fotos', t: 'Registro fotográfico', tipo: 'fotos' },
    { id: 'conclusiones', t: 'Conclusiones', tipo: 'texto' },
    { id: 'recomendaciones', t: 'Recomendaciones', tipo: 'texto', ayuda: 'Una por línea. Empieza la línea con «- » para mostrarla como viñeta.' },
    { id: 'garantia', t: 'Garantía y soporte', tipo: 'texto', ayuda: 'Indica plazo, qué cubre y qué la anula.' },
    { id: 'firmas', t: 'Entrega y firmas', tipo: 'firmas' }
  ];

  const NORMAS = [
    'ANSI/TIA-568.0 · Cableado genérico para clientes', 'ANSI/TIA-568.1 · Cableado en edificios comerciales',
    'ANSI/TIA-568.2 · Cableado de par trenzado balanceado', 'ANSI/TIA-568.3 · Cableado de fibra óptica',
    'ANSI/TIA-569 · Rutas y espacios de telecomunicaciones', 'ANSI/TIA-606 · Administración y etiquetado',
    'ANSI/TIA-607 · Puesta a tierra y unión equipotencial', 'ISO/IEC 11801 · Cableado genérico',
    'IEEE 802.3 · Ethernet y PoE', 'IEEE 802.1Q · VLAN', 'IEEE 802.11 · Redes inalámbricas', 'NFPA 70 (NEC) · Instalaciones eléctricas'
  ];

  const comunes = ['resumen', 'alcance', 'actividades', 'fotos', 'conclusiones', 'recomendaciones', 'firmas'];
  const PLANTILLAS = {
    cableado: { t: 'Cableado estructurado', d: 'Puntos de red, fibra, certificación, etiquetado y materiales.', titulo: 'Informe de cableado estructurado',
      sec: [...comunes, 'normas', 'puntos', 'fibra', 'materiales', 'hallazgos'],
      alcance: 'Documentar la instalación de cableado estructurado, la ubicación e identificación de cada punto de red y los resultados de las pruebas.\n\nEl alcance comprende:\n- Tendido y terminación de cableado.\n- Identificación de puntos, paneles y puertos.\n- Pruebas de los enlaces instalados.' },
    redes: { t: 'Redes', d: 'Equipos activos, VLAN, direccionamiento, Wi-Fi y pruebas.', titulo: 'Informe de infraestructura de red',
      sec: [...comunes, 'equipos', 'vlans', 'wifi', 'pruebas', 'hallazgos'],
      alcance: 'Documentar la infraestructura de red del cliente: equipos activos, segmentación, direccionamiento IP y cobertura inalámbrica.\n\nEl alcance comprende:\n- Inventario de equipos de red.\n- Diseño lógico y direccionamiento.\n- Pruebas de conectividad y servicio.' },
    config: { t: 'Configuración de equipos', d: 'Parámetros aplicados en routers, switches, AP o firewall.', titulo: 'Informe de configuración de equipos',
      sec: [...comunes, 'equipos', 'vlans', 'configs', 'pruebas'],
      alcance: 'Documentar la configuración aplicada en los equipos de red y su verificación.\n\nEl alcance comprende:\n- Identificación de los equipos intervenidos.\n- Parámetros y configuraciones aplicadas.\n- Pruebas posteriores al cambio.' },
    completo: { t: 'Proyecto completo', d: 'Todas las secciones, para la entrega final de una obra.', titulo: 'Informe de entrega de proyecto',
      sec: SECCIONES.filter(s => !s.fija).map(s => s.id),
      alcance: 'Documentar la entrega del proyecto de infraestructura de red: cableado, equipos activos, configuración y pruebas de funcionamiento.' }
  };

  const EMPRESA = { nombre: 'Conéctate Soporte y Tecnologías', nit: '', tel: '+502 5646-6948', email: 'soporte@conectategt.online', web: 'conectategt.online', dir: '' };
  return { SECCIONES, NORMAS, PLANTILLAS, EMPRESA, SEV: ['Crítico', 'Alto', 'Medio', 'Bajo'], FASES: ['Antes', 'Durante', 'Después', 'General'] };
})();

/* Definición de secciones, tablas y plantillas. Para agregar un campo o una
   sección basta con editar este archivo: el editor y el informe se adaptan. */
window.DATOS = (function () {
  const RES = ['Pendiente', 'Pasa', 'Falla'];
  const T = (k, l, w) => ({ k, l, w });
  const N = (k, l, w) => ({ k, l, w, num: true });
  const S = (k, l, op, w) => ({ k, l, op, w });

  const n = v => window.INFORME.num(v), q = v => window.INFORME.dinero(v);
  const por = (...v) => v.some(x => x === null) ? null : v.reduce((a, b) => a * b, 1);
  /* Columna calculada: no se escribe, se obtiene de la misma fila. */
  const C = (k, l, w, calc) => ({ k, l, w, calc, num: true });
  const TEN = ['Pendiente', 'Cumple', 'No cumple', 'No aplica'];

  /* g: grupo del menú · prueba: la sección cuenta resultados · total: columna calculada que se suma. */
  const SECCIONES = [
    { id: 'general', g: 'Documento', t: 'Datos generales', tipo: 'general', fija: true },
    { id: 'resumen', g: 'Documento', t: 'Resumen ejecutivo', tipo: 'texto', ayuda: 'Si lo dejas vacío, se escribe solo con los datos del informe.' },
    { id: 'antecedentes', g: 'Documento', t: 'Antecedentes', tipo: 'texto', ayuda: 'Situación encontrada y motivo del trabajo.' },
    { id: 'alcance', g: 'Documento', t: 'Objetivo y alcance', corto: 'Descripción del trabajo', tipo: 'texto', ayuda: 'Ya hay un texto base; ajústalo a lo que hiciste.' },
    { id: 'metodologia', g: 'Documento', t: 'Metodología', tipo: 'texto', ayuda: 'Cómo se ejecutó y se verificó el trabajo, y con qué instrumentos.' },
    { id: 'normas', g: 'Documento', t: 'Normas de referencia', tipo: 'normas', ayuda: 'Marca solo las que realmente se aplicaron en el trabajo.' },
    { id: 'actividades', g: 'Documento', t: 'Actividades realizadas', tipo: 'tabla', fila: 'actividad', cols: [T('fecha', 'Fecha', 14), T('act', 'Actividad', 50), T('area', 'Área', 20), S('estado', 'Estado', ['Pendiente', 'En proceso', 'Completada'], 16)] },

    { id: 'rack', g: 'Redes', t: 'Ordenamiento de rack e infraestructura', corto: 'Ordenamiento de rack', tipo: 'tabla', areas: true, fila: 'área', ayuda: 'Agrega cada área que ordenaste, con sus fotos de antes y después.', rapidas: [['Rack principal', 'Ordenamiento de rack'], ['Patch panel', 'Etiquetado'], ['Switches', 'Peinado de cables'], ['Canaletas y bandejas', 'Canalización'], ['Cuarto de equipos', 'Limpieza y orden'], ['Puestos de trabajo', 'Peinado de cables']],
      cols: [T('area', 'Área', 26), S('trab', 'Trabajo', ['Ordenamiento de rack', 'Peinado de cables', 'Etiquetado', 'Canalización', 'Cambio de patch cords', 'Retiro de cable en desuso', 'Limpieza y orden', 'Otro'], 24), S('estado', 'Estado', ['Pendiente', 'En proceso', 'Completado'], 16), T('obs', 'Qué se hizo', 34)] },
    { id: 'puntos', g: 'Redes', t: 'Puntos de red', tipo: 'tabla', fila: 'punto', prueba: 'Puntos de red', gen: { pre: 'D-', n: 24, sel: 'cat', val: 'Cat 6', pan: 'panel', panL: 'Panel', panP: 'PP1' }, ayuda: 'El enlace permanente horizontal no debe pasar de 90 m; los que lo superen se señalan en la revisión.', cols: [T('id', 'Punto', 11), T('ubi', 'Ubicación', 25), T('panel', 'Panel / puerto', 16), S('cat', 'Categoría', ['Cat 5e', 'Cat 6', 'Cat 6A', 'Cat 7', 'Cat 8'], 12), N('long', 'Long. (m)', 10), S('res', 'Resultado', RES, 12), T('obs', 'Observación', 14)] },
    { id: 'camaras', g: 'Redes', t: 'Cámaras de seguridad', tipo: 'tabla', fila: 'cámara', prueba: 'Cámaras', gen: { pre: 'CAM-', n: 8, sel: 'tipo', val: 'Domo', pan: 'con', panL: 'Grabador', panP: 'NVR1' }, ayuda: 'Cada cámara aparece en el mapa, conectada a su grabador. No escribas contraseñas aquí.', cols: [T('id', 'Cámara', 11), T('ubi', 'Ubicación', 23), S('tipo', 'Tipo', ['Domo', 'Bala', 'PTZ', 'Torreta', 'Ojo de pez', 'Otra'], 11), T('mod', 'Marca y modelo', 16), T('ip', 'Dirección IP', 13), T('con', 'Grabador / canal', 13), S('res', 'Resultado', RES, 12), T('obs', 'Observación', 14)] },
    { id: 'fibra', g: 'Redes', t: 'Enlaces de fibra óptica', tipo: 'tabla', fila: 'enlace', prueba: 'Enlaces de fibra', ayuda: 'Al escribir pérdida y límite, el resultado se calcula solo.', cols: [T('id', 'Enlace', 11), T('ori', 'Origen', 17), T('des', 'Destino', 17), S('tipo', 'Fibra', ['OS2', 'OM3', 'OM4', 'OM5', 'G.652D', 'G.657A'], 11), N('long', 'Long. (m)', 11), N('perd', 'Pérdida (dB)', 11), N('lim', 'Límite (dB)', 10), S('res', 'Resultado', RES, 12)] },
    { id: 'equipos', g: 'Redes', t: 'Equipos instalados', tipo: 'tabla', fila: 'equipo', ayuda: 'Agrega los equipos por su ícono y elige a cuál se conecta cada uno. Anota de qué puerto sale y a cuál llega (en el switch, donde entra la WAN), y en «Etiqueta del cable» la que lleva pegada. La IP es opcional.', cols: [T('n', 'Nombre', 12), T('tipo', 'Equipo', 13), T('mod', 'Marca y modelo', 17), T('serie', 'Serie / MAC', 15), T('ubi', 'Ubicación', 13), T('ip', 'IP de gestión', 14), T('con', 'Conectado a', 11), T('pto', 'Sale del puerto', 9), T('ptoe', 'Llega al puerto', 9), T('etq', 'Etiqueta del cable', 11), T('fw', 'Firmware', 9)] },
    { id: 'patch', g: 'Redes', t: 'Etiquetado de cables y patch panel', corto: 'Etiquetado de cables', tipo: 'tabla', fila: 'cable', gen: { pre: 'D-', n: 24, sel: 'estado', val: 'Por identificar', pan: 'panel', panL: 'Patch panel (opcional)', panP: 'PP1', pto: 'pto' }, ayuda: 'Una fila por cable: de qué equipo y puerto sale, por qué puerto del patch panel pasa y a dónde llega. Para teléfonos elige «Telefonía» y su propio patch panel, si lo hay.', cols: [T('id', 'Etiqueta', 10), S('serv', 'Uso', ['Datos', 'Telefonía', 'Cámaras', 'Wi-Fi', 'Otro'], 11), T('con', 'Sale de / puerto', 18), T('panel', 'Patch panel', 11), T('pto', 'Puerto del panel', 9), T('ubi', 'Va hacia', 19), T('ptod', 'Llega al puerto', 9), T('ip', 'IP', 12), S('estado', 'Estado', ['Por identificar', 'Identificado', 'Etiquetado'], 15), T('obs', 'Observación', 16)] },
    { id: 'sinid', g: 'Redes', t: 'Puntos sin identificar', tipo: 'tabla', areas: true, fila: 'caso', ayuda: 'Deja constancia, con foto y explicación, de los puntos que no se pudieron identificar y por qué quedaron así.',
      cols: [T('area', 'Lugar', 22), S('mot', 'Motivo', ['Un cable alimenta varios puntos', 'Sin acceso al cable o al punto', 'Área cerrada u ocupada', 'Cable cortado o dañado', 'Cable sin conexión en el otro extremo', 'Otro motivo'], 22), T('cab', 'Etiqueta del cable', 12), N('tot', 'Puntos que salen de ese cable', 10), N('ide', 'Puntos identificados', 10), T('obs', 'Explicación', 24)] },
    { id: 'mapas', g: 'Redes', t: 'Mapas de red y diagramas', tipo: 'mapas', ayuda: 'El mapa se dibuja solo con tus equipos y cámaras. Arrastra para acomodar y toca un equipo para editarlo.' },
    { id: 'vlans', g: 'Redes', t: 'VLAN y direccionamiento IP', tipo: 'tabla', fila: 'red', cols: [T('vid', 'VLAN', 8), T('nom', 'Nombre', 18), T('red', 'Subred', 20), T('gw', 'Puerta de enlace', 18), T('dhcp', 'Rango DHCP', 20), T('uso', 'Uso', 16)] },
    { id: 'wifi', g: 'Redes', t: 'Redes inalámbricas', tipo: 'tabla', fila: 'red Wi-Fi', ayuda: 'No escribas contraseñas aquí; entrégalas por un medio aparte.', cols: [T('ssid', 'SSID', 24), S('banda', 'Banda', ['2.4 GHz', '5 GHz', '6 GHz', '2.4 / 5 GHz', '2.4 / 5 / 6 GHz'], 18), S('seg', 'Seguridad', ['WPA2-Personal', 'WPA3-Personal', 'WPA2/WPA3', 'WPA2-Enterprise', 'WPA3-Enterprise', 'Abierta con portal'], 22), T('vlan', 'VLAN', 10), T('uso', 'Uso', 26)] },
    { id: 'configs', g: 'Redes', t: 'Configuraciones aplicadas', tipo: 'configs' },

    { id: 'tableros', g: 'Electricidad', t: 'Tableros y circuitos', tipo: 'tabla', fila: 'circuito', prueba: 'Circuitos eléctricos', ayuda: 'La revisión avisa si la corriente medida supera el 80 % de la protección.', cols: [T('tab', 'Tablero', 11), T('cir', 'Circuito', 10), T('desc', 'Carga que alimenta', 21), N('volt', 'Voltaje (V)', 10), N('prot', 'Protección (A)', 12), T('cal', 'Calibre', 11), N('med', 'Medido (A)', 11), S('res', 'Resultado', RES, 14)] },
    { id: 'medelec', g: 'Electricidad', t: 'Mediciones eléctricas', tipo: 'tabla', fila: 'medición', prueba: 'Mediciones eléctricas', ayuda: 'Por ejemplo: voltaje, resistencia de tierra, aislamiento o continuidad.', cols: [T('pto', 'Punto de medición', 22), T('par', 'Parámetro', 20), T('esp', 'Esperado', 14), T('obt', 'Medido', 13), T('ins', 'Instrumento', 17), S('res', 'Resultado', RES, 14)] },
    { id: 'inversores', g: 'Electricidad', t: 'Inversores y UPS', tipo: 'tabla', fila: 'inversor', prueba: 'Inversores y UPS', cols: [T('id', 'Identificación', 13), S('tipo', 'Tipo', ['Conectado a red', 'Híbrido', 'Aislado', 'Inversor cargador', 'UPS'], 15), T('mod', 'Marca y modelo', 18), T('serie', 'Serie', 13), N('pot', 'Potencia (kW)', 11), T('ent', 'Entrada', 10), T('sal', 'Salida', 10), S('res', 'Resultado', RES, 13)] },
    { id: 'strings', g: 'Electricidad', t: 'Arreglos de paneles solares', tipo: 'tabla', fila: 'arreglo', prueba: 'Arreglos solares', total: ['kwp', 'Potencia total instalada', 'kWp'], cols: [T('id', 'Arreglo', 12), T('inv', 'Inversor / MPPT', 17), N('cant', 'Paneles', 11), N('w', 'W por panel', 12), N('voc', 'Voc (V)', 11), N('isc', 'Isc (A)', 11), S('res', 'Resultado', RES, 13), C('kwp', 'kWp', 11, f => { const v = por(n(f.cant), n(f.w)); return v === null ? null : v / 1000; })] },
    { id: 'baterias', g: 'Electricidad', t: 'Banco de baterías', tipo: 'tabla', fila: 'banco', total: ['kwh', 'Energía nominal total', 'kWh'], ayuda: 'Escribe el voltaje y la capacidad de cada batería. La energía es nominal, no la utilizable.', cols: [T('id', 'Banco', 13), S('tec', 'Tecnología', ['Litio (LiFePO4)', 'Litio (otra)', 'AGM', 'Gel', 'Plomo abierto'], 19), T('mod', 'Marca y modelo', 22), N('cant', 'Cantidad', 11), N('v', 'Voltaje (V)', 11), N('ah', 'Capacidad (Ah)', 13), C('kwh', 'kWh', 11, f => { const v = por(n(f.cant), n(f.v), n(f.ah)); return v === null ? null : v / 1000; })] },
    { id: 'seguridad', g: 'Electricidad', t: 'Verificación de seguridad eléctrica', tipo: 'tabla', fila: 'aspecto', cols: [T('asp', 'Aspecto verificado', 48), S('estado', 'Estado', TEN, 16), T('obs', 'Observación', 36)] },

    { id: 'pruebas', g: 'Resultados', t: 'Pruebas y verificación', tipo: 'tabla', fila: 'prueba', prueba: 'Pruebas', cols: [T('pru', 'Prueba', 28), T('her', 'Herramienta', 18), T('esp', 'Esperado', 18), T('obt', 'Obtenido', 22), S('res', 'Resultado', RES, 14)] },
    { id: 'hallazgos', g: 'Resultados', t: 'Hallazgos', tipo: 'hallazgos' },
    { id: 'materiales', g: 'Resultados', t: 'Materiales utilizados', tipo: 'tabla', fila: 'material', cols: [T('desc', 'Descripción', 50), T('marca', 'Marca', 20), N('cant', 'Cantidad', 15), T('uni', 'Unidad', 15)] },
    { id: 'inversion', g: 'Resultados', t: 'Inversión del proyecto', tipo: 'tabla', fila: 'renglón', total: ['tot', 'Inversión total', 'Q'], ayuda: 'Montos en quetzales. La coma separa miles y el punto, decimales.', cols: [T('ren', 'Renglón', 12), T('desc', 'Descripción', 42), N('cant', 'Cantidad', 12), N('pre', 'Precio unitario (Q)', 17), C('tot', 'Total (Q)', 17, f => por(q(f.cant), q(f.pre)))] },
    /* Solo en presupuestos. */
    { id: 'pres', g: 'Presupuesto', t: 'Detalle del presupuesto', tipo: 'tabla', solo: true, mini: true, fila: 'renglón', total: ['tot', 'Total', 'Q'], ayuda: 'Un renglón por producto o servicio, con su foto. Precios en quetzales: la coma separa miles y el punto, decimales.', cols: [T('desc', 'Producto o servicio', 28), { ...T('det', 'Descripción', 34), ta: true }, N('cant', 'Cantidad', 10), S('uni', 'Unidad', ['Unidad', 'Servicio', 'Punto', 'Metro', 'Rollo', 'Caja', 'Juego', 'Hora', 'Global'], 12), N('pre', 'Precio unitario (Q)', 14), C('tot', 'Total (Q)', 14, f => { const v = por(q(f.cant), q(f.pre)); return v === null ? null : Math.round(v * 100 + 1e-6) / 100; })] },
    { id: 'oferta', g: 'Presupuesto', t: 'Condiciones', tipo: 'oferta', solo: true, ayuda: 'Lo que quede vacío no sale en el presupuesto.' },
    { id: 'fotos', g: 'Resultados', t: 'Registro fotográfico', tipo: 'fotos' },

    { id: 'conclusiones', g: 'Cierre', t: 'Conclusiones', tipo: 'texto' },
    { id: 'recomendaciones', g: 'Cierre', t: 'Recomendaciones', tipo: 'texto', ayuda: 'Una por línea. Empieza la línea con «- » para mostrarla como viñeta.' },
    { id: 'garantia', g: 'Cierre', t: 'Garantía y soporte', tipo: 'texto', ayuda: 'Indica plazo, qué cubre y qué la anula.' },
    { id: 'firmas', g: 'Cierre', t: 'Entrega y firmas', tipo: 'firmas' }
  ];

  /* Columnas secundarias: ocultas hasta que se piden o tienen datos. */
  const EXTRA = { actividades: ['area'], puntos: ['panel', 'obs'], patch: ['ip', 'obs'], camaras: ['ip', 'obs'], fibra: ['long'], equipos: ['serie', 'ubi', 'fw'], vlans: ['dhcp'], tableros: ['volt', 'cal'], medelec: ['ins'], inversores: ['serie', 'ent', 'sal'], strings: ['voc', 'isc'], baterias: ['mod'], pruebas: ['her'], materiales: ['marca'], inversion: ['ren'] };
  SECCIONES.forEach(s => (EXTRA[s.id] || []).forEach(k => { s.cols.find(c => c.k === k).x = true; }));

  /* Tablas cuyas filas admiten foto, y las columnas que forman su descripción. */
  const FOTO = { pres: ['desc'], rack: ['area'], sinid: ['area', 'cab'], patch: ['id', 'ubi'], puntos: ['id', 'ubi'], camaras: ['id', 'ubi'], fibra: ['id', 'ori', 'des'], equipos: ['n', 'tipo', 'ubi'], tableros: ['tab', 'cir', 'desc'], medelec: ['pto', 'par'], inversores: ['id', 'mod'], strings: ['id', 'inv'], baterias: ['id', 'mod'], seguridad: ['asp'], actividades: ['act'], pruebas: ['pru'] };

  /* Paso del editor en que aparece cada sección. */
  const CIERRE = ['oferta', 'fotos', 'hallazgos', 'conclusiones', 'recomendaciones', 'garantia', 'resumen', 'firmas'];
  const pasoDe = id => id === 'general' ? 1 : CIERRE.includes(id) ? 3 : 2;

  const NORMAS = [
    'ANSI/TIA-568.0 · Cableado genérico para clientes', 'ANSI/TIA-568.1 · Cableado en edificios comerciales',
    'ANSI/TIA-568.2 · Cableado de par trenzado balanceado', 'ANSI/TIA-568.3 · Cableado de fibra óptica',
    'ANSI/TIA-569 · Rutas y espacios de telecomunicaciones', 'ANSI/TIA-606 · Administración y etiquetado',
    'ANSI/TIA-607 · Puesta a tierra y unión equipotencial', 'ISO/IEC 11801 · Cableado genérico',
    'IEEE 802.3 · Ethernet y PoE', 'IEEE 802.1Q · VLAN', 'IEEE 802.11 · Redes inalámbricas',
    'NFPA 70 (NEC) · Instalaciones eléctricas', 'NFPA 70 (NEC), artículo 250 · Puesta a tierra', 'NFPA 70 (NEC), artículo 690 · Sistemas solares fotovoltaicos',
    'NFPA 70E · Seguridad eléctrica en el trabajo', 'IEC 62446-1 · Documentación y pruebas de sistemas fotovoltaicos', 'CNEE NTGDR · Generación distribuida renovable (Guatemala)'
  ];

  const comunes = ['resumen', 'alcance', 'fotos', 'conclusiones', 'recomendaciones', 'firmas'];
  const segura = ['Desenergización y bloqueo antes de intervenir', 'Verificación de ausencia de tensión', 'Uso de equipo de protección personal', 'Conexión de puesta a tierra', 'Apriete de terminales y conexiones', 'Rotulación de tableros y circuitos', 'Cubiertas y espacios de trabajo libres'].map(asp => ({ asp, estado: 'Pendiente', obs: '' }));
  const PLANTILLAS = {
    cableado: { t: 'Cableado estructurado', icono: 'punto', d: 'Puntos de red, patch panel, fibra y materiales.', titulo: 'Informe de cableado estructurado',
      sec: [...comunes, 'rack', 'patch', 'puntos', 'materiales'],
      alcance: 'Documentar la instalación de cableado estructurado, la ubicación e identificación de cada punto de red y los resultados de las pruebas.\n\nEl alcance comprende:\n- Tendido y terminación de cableado.\n- Identificación de puntos, paneles y puertos.\n- Pruebas de los enlaces instalados.' },
    orden: { t: 'Ordenamiento de cableado', icono: 'rack', d: 'Racks, cables etiquetados, mapa de conexiones y fotos de antes y después.', titulo: 'Informe de ordenamiento de cableado',
      sec: [...comunes, 'rack', 'equipos', 'patch', 'sinid', 'mapas', 'materiales'],
      alcance: 'Documentar el ordenamiento de la infraestructura de cableado y la identificación de sus conexiones.\n\nEl alcance comprende:\n- Ordenamiento de racks, gabinetes y canalizaciones.\n- Identificación y etiquetado de cables y puertos.\n- Mapa general de la red con sus etiquetas.\n- Registro fotográfico de antes y después.' },
    redes: { t: 'Redes y configuración', icono: 'switch', d: 'Equipos, mapa de red, VLAN, Wi-Fi y configuraciones.', titulo: 'Informe de infraestructura de red',
      sec: [...comunes, 'equipos', 'mapas', 'vlans'],
      alcance: 'Documentar la infraestructura de red: equipos activos, segmentación, direccionamiento IP y cobertura inalámbrica.\n\nEl alcance comprende:\n- Inventario de equipos de red.\n- Mapa de red y direccionamiento.\n- Pruebas de conectividad y servicio.' },
    config: { oculta: true, t: 'Configuración de equipos', d: 'Parámetros aplicados en routers, switches, AP o firewall.', titulo: 'Informe de configuración de equipos',
      sec: [...comunes, 'mapas', 'equipos', 'vlans', 'configs', 'pruebas'],
      alcance: 'Documentar la configuración aplicada en los equipos de red y su verificación.\n\nEl alcance comprende:\n- Identificación de los equipos intervenidos.\n- Parámetros y configuraciones aplicadas.\n- Pruebas posteriores al cambio.' },
    cctv: { t: 'Cámaras de seguridad', icono: 'camara', d: 'Cámaras con foto, grabadores, pruebas y materiales.', titulo: 'Informe de sistema de videovigilancia',
      sec: [...comunes, 'camaras', 'equipos', 'materiales'],
      alcance: 'Documentar la instalación del sistema de videovigilancia, la ubicación de cada cámara y su funcionamiento.\n\nEl alcance comprende:\n- Instalación e identificación de cámaras.\n- Conexión y configuración del grabador.\n- Verificación de imagen y grabación.' },
    electrico: { t: 'Instalación eléctrica', icono: 'tablero', d: 'Tableros, circuitos, mediciones y verificación de seguridad.', titulo: 'Informe de instalación eléctrica',
      sec: [...comunes, 'tableros', 'medelec', 'seguridad'], seguridad: segura,
      alcance: 'Documentar los trabajos realizados en el área eléctrica y los resultados de su verificación.\n\nEl alcance comprende:\n- Identificación de tableros, circuitos y protecciones.\n- Mediciones eléctricas.\n- Verificación de condiciones de seguridad.' },
    inversores: { t: 'Inversores y energía solar', icono: 'inversor', d: 'Inversores, UPS, paneles, baterías y puesta en marcha.', titulo: 'Informe de instalación de inversores',
      sec: [...comunes, 'inversores', 'strings', 'baterias'], seguridad: segura,
      alcance: 'Documentar la instalación y puesta en marcha del sistema de inversores y sus componentes.\n\nEl alcance comprende:\n- Identificación de inversores, paneles y baterías.\n- Diagrama general del sistema.\n- Mediciones y pruebas de puesta en marcha.' },
    inversion: { t: 'Proyecto de inversión', icono: 'monto', d: 'Alcance, montos por renglón y total en quetzales.', titulo: 'Informe de proyecto de inversión',
      sec: [...comunes, 'inversion'],
      alcance: 'Presentar el alcance del proyecto y la inversión que requiere, detallada por renglón.' },
    presupuesto: { t: 'Presupuesto', icono: 'cotiza', d: 'Cotización con fotos, precios, condiciones y firma de aceptación.', titulo: 'Presupuesto',
      sec: ['alcance', 'pres', 'oferta', 'fotos', 'firmas'], alcance: '' },
    completo: { oculta: true, t: 'Proyecto completo de red', d: 'Cableado, equipos, configuración y pruebas en un solo documento.', titulo: 'Informe de entrega de proyecto',
      sec: SECCIONES.filter(s => !s.fija && !s.solo && s.g !== 'Electricidad' && s.id !== 'inversion').map(s => s.id),
      alcance: 'Documentar la entrega del proyecto de infraestructura de red: cableado, equipos activos, configuración y pruebas de funcionamiento.' }
  };

  const EMPRESA = { nombre: 'Conéctate Soporte y Tecnologías', nit: '', tel: '+502 5646-6948', email: 'soporte@conectategt.online', web: 'conectategt.online', dir: '' };
  return { CIERRE, FOTO, pasoDe, CLASIF: ['Uso interno', 'Público', 'Confidencial'], IMPUESTO: ['IVA incluido', 'Sumar IVA (12 %)', 'Sin indicar'], OFERTA: [['validez', 'Validez de la oferta', 'Ej. 15 días'], ['plazo', 'Tiempo de entrega', 'Ej. 5 días hábiles después del anticipo'], ['pago', 'Forma de pago', 'Ej. 50 % de anticipo y 50 % contra entrega'], ['respaldo', 'Garantía', 'Ej. 12 meses en equipos'], ['condiciones', 'Otras condiciones', 'Ej. No incluye obra civil']], IVA: ['Sin indicar', 'IVA incluido', 'IVA no incluido'], SECCIONES, NORMAS, PLANTILLAS, EMPRESA, SEV: ['Crítico', 'Alto', 'Medio', 'Bajo'], FASES: ['Antes', 'Durante', 'Después', 'General'] };
})();

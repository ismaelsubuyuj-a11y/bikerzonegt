/* Reglas de la red de fibra: hilos, puertos, rutas por postes, potencia y materiales.
   No toca la pantalla ni la base de datos. */
window.RED = (() => {
  const TIPOS = {
    olt:     { nombre: 'OLT', largo: 'OLT (central)', color: '#B42318', pre: 'OLT', plural: 'OLT' },
    odf:     { nombre: 'ODF', largo: 'ODF (distribuidor de fibra)', color: '#0F6E67', pre: 'ODF', plural: 'ODF' },
    switch:  { nombre: 'Switch', largo: 'Switch de fibra', color: '#4338CA', pre: 'SW', plural: 'Switches' },
    mufa:    { nombre: 'Mufa', largo: 'Mufa de empalme', color: '#7C3AED', pre: 'MUF', plural: 'Mufas' },
    nap:     { nombre: 'Caja NAP', largo: 'Caja NAP (distribución)', color: '#0B7A4B', pre: 'NAP', plural: 'Cajas NAP' },
    cliente: { nombre: 'Cliente', largo: 'Cliente (ONT)', color: '#1D4ED8', pre: 'CLI', plural: 'Clientes' },
    poste:   { nombre: 'Poste', largo: 'Poste', color: '#475467', pre: 'POST', plural: 'Postes' },
    reserva: { nombre: 'Reserva', largo: 'Reserva de fibra', color: '#A34A06', pre: 'RES', plural: 'Reservas' }
  };
  const ESTADOS = { planificado: 'Planificado', en_obra: 'En obra', instalado: 'Instalado' };
  const HILOS = [1, 2, 4, 6, 8, 12, 24, 48, 96], DIVISORES = ['1x2', '1x4', '1x8', '1x16', '1x32'];
  const COLOR_FIBRA = { G652D: '#2F80ED', G657A1: '#14B8A6', G657A2: '#A855F7', OM3: '#F97316', OM4: '#EF4444' };
  /* TIA-598-C: 12 colores por tubo */
  const COL = [['Azul', '#1D4ED8'], ['Naranja', '#EA580C'], ['Verde', '#16A34A'], ['Marrón', '#78350F'], ['Gris', '#6B7280'], ['Blanco', '#F9FAFB'], ['Rojo', '#DC2626'], ['Negro', '#111827'], ['Amarillo', '#FACC15'], ['Violeta', '#7C3AED'], ['Rosa', '#EC4899'], ['Aqua', '#06B6D4']];
  const hilo = n => ({ n, nombre: COL[(n - 1) % 12][0], hex: COL[(n - 1) % 12][1], tubo: Math.floor((n - 1) / 12) + 1 });

  const S = { proyecto: null, puntos: [], tramos: [], tipos: [] };
  let porId = new Map();
  const cargar = d => { Object.assign(S, d); indexar(); };
  const indexar = () => { arbol = null; porId = new Map(S.puntos.map(p => [p.id, p])); };
  const punto = id => porId.get(id) || null;
  const tramo = id => S.tramos.find(t => t.id === id) || null;
  const tipoFibra = c => S.tipos.find(t => t.codigo === c) || null;
  const deTipo = (...k) => S.puntos.filter(p => k.includes(p.tipo));
  const otro = (t, id) => t.desde_id === id ? t.hasta_id : t.desde_id;
  const tramosDe = id => S.tramos.filter(t => t.desde_id === id || t.hasta_id === id);
  const salidas = x => parseInt(String(x || '1x8').split('x')[1], 10) || 0;

  const RAD = Math.PI / 180;
  function dist(a, b) {
    const s1 = Math.sin((b.lat - a.lat) * RAD / 2), s2 = Math.sin((b.lng - a.lng) * RAD / 2);
    const h = s1 * s1 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * s2 * s2;
    return 12742000 * Math.asin(Math.sqrt(h));
  }
  const recorrido = pts => pts.reduce((m, p, i) => i ? m + dist(pts[i - 1], p) : 0, 0);
  const longitud = pts => Math.round(recorrido(pts) * CONFIG.HOLGURA);
  const linea = t => { const a = punto(t.desde_id), b = punto(t.hasta_id); return a && b ? [a, ...(t.ruta || []), b] : null; };

  function codigoNuevo(tipo) {
    const n = deTipo(tipo).map(p => parseInt(String(p.codigo).split('-').pop(), 10) || 0);
    return TIPOS[tipo].pre + '-' + String(Math.max(0, ...n) + 1).padStart(3, '0');
  }

  /* ----- Puertos e hilos ----- */
  const clientesDe = nap => S.puntos.filter(c => c.tipo === 'cliente' && c.nap_id === nap.id);
  const puertos = (nap, menos) => Array.from({ length: salidas(nap.balanceador) }, (_, i) => ({ n: i + 1, cliente: clientesDe(nap).find(c => c.puerto === i + 1 && c.id !== menos) || null }));
  const libres = nap => puertos(nap).filter(p => !p.cliente).map(p => p.n);
  const consumidos = t => Array.isArray(t.hilos_nap) && t.hilos_nap.length ? t.hilos_nap : t.hilo_nap ? [t.hilo_nap] : [];
  const fibrasDe = t => t.fibras || Array.from({ length: t.hilos || 0 }, (_, i) => i + 1);
  const usados = (cable, menos) => tramosDe(cable.id).filter(t => t.id !== menos).flatMap(consumidos);
  const ramasDe = odf => tramosDe(odf.id).filter(t => punto(otro(t, odf.id))?.tipo !== 'olt').length;
  function napDe(t) {
    const a = punto(t.desde_id), b = punto(t.hasta_id);
    return b?.tipo === 'nap' ? b.id : a?.tipo === 'nap' ? a.id : null;
  }
  /* Tramo por el que llega la fibra a una caja NAP */
  const entradaDe = p => S.tramos.find(t => {
    const o = punto(otro(t, p.id));
    return napDe(t) === p.id && o && o.tipo !== 'cliente' && (consumidos(t).length || o.splitter);
  }) || null;
  function cadena(p) {
    const saltos = [], vistos = new Set(); let c = p;
    while (c && !vistos.has(c.id)) {
      vistos.add(c.id); const t = entradaDe(c); if (!t) break;
      saltos.unshift({ tramo: t, destino: c }); c = punto(otro(t, c.id));
    }
    return { saltos, origen: c };
  }
  function destinoHilo(t, f) {
    for (let g = 0; t && g < 200; g++) {
      if (consumidos(t).includes(f)) return punto(napDe(t));
      const id = t.id; t = S.tramos.find(x => x.continua_de === id && fibrasDe(x).includes(f));
    }
    return null;
  }

  /* Camino más corto entre dos elementos pasando solo por postes separados como máximo `max` metros */
  function porPostes(a, b, max) {
    if (!a || !b) return null;
    const n = [a, ...S.puntos.filter(p => p.id !== a.id && p.id !== b.id && (p.tipo === 'poste' || p.tipo === 'reserva')), b];
    const d = n.map(() => Infinity), ant = n.map(() => -1), listo = n.map(() => false), fin = n.length - 1; d[0] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i <= fin; i++) if (!listo[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
      if (u < 0 || u === fin) break; listo[u] = true;
      for (let v = 0; v <= fin; v++) if (!listo[v]) { const w = dist(n[u], n[v]); if (w <= max && d[u] + w < d[v]) { d[v] = d[u] + w; ant[v] = u; } }
    }
    if (d[fin] === Infinity) return null;
    const r = []; for (let v = ant[fin]; v > 0; v = ant[v]) r.unshift(paso(n[v])); return r;
  }
  const paso = q => ({ lat: q.lat, lng: q.lng, poste_id: q.id });
  /* Lugar de la ruta donde menos se alarga al agregar el punto */
  function lugar(t, q) {
    const l = linea(t); let k = 0, c = Infinity;
    for (let i = 0; i < l.length - 1; i++) { const x = dist(l[i], q) + dist(q, l[i + 1]) - dist(l[i], l[i + 1]); if (x < c) { c = x; k = i; } }
    return k;
  }

  /* ----- Potencia -----
     Divisores PLC: pérdida máxima típica. Sensibilidad de la ONT según ITU-T G.984.2 (B+ y C+) y G.9807.1 (N1). */
  const DIV_DB = { '1x2': 3.7, '1x4': 7.2, '1x8': 10.5, '1x16': 13.7, '1x32': 17.0 }, CONECTOR = 0.3, EMPALME = 0.05, SATURA = -8;
  const ONT = { 'B+': { nombre: 'GPON clase B+', sens: -27 }, 'C+': { nombre: 'GPON clase C+', sens: -30 }, XGS: { nombre: 'XGS-PON clase N1', sens: -28 } };
  const modelo = p => CATALOGO_OLT.find(m => m.id === p?.modelo) || null;
  /* Recorrido más corto desde cualquier OLT hasta cada elemento. Se calcula una vez por cambio. */
  let arbol = null;
  function calcularArbol() {
    const d = new Map(), ant = new Map(), listo = new Set(), ady = new Map(S.puntos.map(p => [p.id, []]));
    S.tramos.forEach(t => { if (ady.has(t.desde_id) && ady.has(t.hasta_id)) { ady.get(t.desde_id).push(t); ady.get(t.hasta_id).push(t); } });
    deTipo('olt').forEach(o => d.set(o.id, 0));
    for (;;) {
      let u = null; for (const [k, v] of d) if (!listo.has(k) && (u === null || v < d.get(u))) u = k;
      if (u === null) break; listo.add(u);
      if (punto(u).tipo === 'cliente') continue;
      for (const t of ady.get(u)) { const v = otro(t, u), w = d.get(u) + (t.longitud_m || 0) + 1; if (!listo.has(v) && w < (d.get(v) ?? Infinity)) { d.set(v, w); ant.set(v, t); } }
    }
    return { d, ant };
  }
  function camino(id) {
    arbol = arbol || calcularArbol(); if (!arbol.d.has(id)) return null;
    const nodos = [punto(id)], ts = []; let c = id;
    while (arbol.ant.has(c)) { const t = arbol.ant.get(c); ts.unshift(t); c = otro(t, c); nodos.unshift(punto(c)); }
    return { nodos, tramos: ts };
  }
  /* op: {ont, margen, tx (opcional), nap: {id: dB}} */
  function potencia(cliente, op) {
    const r = camino(cliente.id);
    if (!r) return { ok: false, clase: 'nada', estado: 'Sin ruta', texto: deTipo('olt').length ? 'No hay un recorrido de fibra completo desde la OLT hasta este cliente.' : 'Coloque una OLT y conéctela para calcular la potencia.' };
    const m = modelo(r.nodos[0]), tx = op.tx ?? m?.txDbm ?? 3, ont = ONT[op.ont] || ONT[m?.tecnologia === 'XGS-PON' ? 'XGS' : 'B+'];
    let p = tx, metros = 0; const pasos = [{ nodo: r.nodos[0], sale: tx, fibra: 0, caja: 0, metros: 0 }];
    r.tramos.forEach((t, i) => {
      const n = r.nodos[i + 1], sig = r.nodos[i + 2], fibra = (Number(tipoFibra(t.tipo_fibra)?.atenuacion_db_km) || 0.35) * (t.longitud_m || 0) / 1000 + EMPALME;
      let caja = CONECTOR;
      if (n.tipo === 'odf' || n.tipo === 'switch') caja += DIV_DB[n.splitter] || 0;
      /* En una caja intermedia el hilo sigue fusionado: solo divide la caja donde se conecta el cliente. */
      else if (n.tipo === 'nap') caja = sig?.tipo === 'cliente' ? CONECTOR + (op.nap?.[n.id] ?? DIV_DB[n.balanceador || '1x8'] ?? 0) : 0;
      else if (n.tipo === 'mufa' || n.tipo === 'poste' || n.tipo === 'reserva') caja = 0;
      p -= fibra + caja; metros += t.longitud_m || 0;
      pasos.push({ nodo: n, tramo: t, fibra, caja, sale: p, metros: t.longitud_m || 0 });
    });
    const mar = p - ont.sens, f = x => x.toFixed(1);
    const [clase, estado, texto] = p < ont.sens ? ['mal', 'Insuficiente', `La ONT necesita al menos ${ont.sens} dBm y recibe ${f(p)} dBm.`]
      : p > SATURA ? ['medio', 'Saturado', `Llegan ${f(p)} dBm. El máximo es ${SATURA} dBm: agregue un atenuador.`]
      : mar < op.margen ? ['medio', 'Margen bajo', `Funciona, pero el margen de ${f(mar)} dB es menor que los ${op.margen} dB de seguridad.`]
      : ['bien', 'Correcto', `Llegan ${f(p)} dBm, con ${f(mar)} dB de margen.`];
    return { ok: true, clase, estado, texto, tx, rx: p, perdida: tx - p, margen: mar, metros, ont, pasos, tramos: r.tramos };
  }

  function materiales() {
    const fibra = {}, div = {}; let reserva = 0;
    S.tramos.forEach(t => { const k = t.tipo_fibra + '|' + t.hilos; (fibra[k] = fibra[k] || { tipo: t.tipo_fibra, hilos: t.hilos, metros: 0, tramos: 0 }).metros += t.longitud_m || 0; fibra[k].tramos++; });
    S.puntos.forEach(p => { reserva += (p.metros_reserva || 0) + (p.metros_entrada || 0) + (p.metros_salida || 0); const d = p.tipo === 'nap' ? p.balanceador || '1x8' : p.splitter; if (d) div[d] = (div[d] || 0) + 1; });
    return { fibra: Object.values(fibra).sort((a, b) => b.metros - a.metros), divisores: Object.entries(div).sort((a, b) => salidas(a[0]) - salidas(b[0])), reserva, metros: S.tramos.reduce((m, t) => m + (t.longitud_m || 0), 0) };
  }
  function avance(puntos = S.puntos, tramos = S.tramos) {
    const t = puntos.length + tramos.length, i = [...puntos, ...tramos].filter(x => x.estado === 'instalado').length;
    return { total: t, hechos: i, pct: t ? Math.round(i / t * 100) : 0 };
  }
  return { S, TIPOS, ESTADOS, HILOS, DIVISORES, DIV_DB, COLOR_FIBRA, ONT, hilo, cargar, indexar, punto, tramo, tipoFibra, deTipo, otro, tramosDe, salidas, dist, recorrido, longitud, linea, codigoNuevo, clientesDe, puertos, libres, consumidos, fibrasDe, usados, ramasDe, napDe, entradaDe, cadena, destinoHilo, porPostes, paso, lugar, modelo, camino, potencia, materiales, avance };
})();

/* Mapas de red: íconos, ordenamiento automático y dibujo en SVG. */
window.MAPA = (function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* tipo: [nombre, nivel jerárquico, trazo en cuadro de 24x24, palabras que lo identifican] */
  const TIPOS = {
    internet: ['Internet / proveedor', 0, 'M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 8.6 4.7 4.7 0 0 1 17.5 18Z', /internet|proveedor|\bisp\b|nube/i],
    ont: ['ONT / módem', 1, 'M3 13h18v6H3ZM7 16h.01M11 16h.01M12 13V5M9 7l3-3 3 3', /\bont\b|\bolt\b|\bonu\b|m[oó]dem/i],
    router: ['Router', 2, 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 6v4M10.5 7.5 12 6l1.5 1.5M12 18v-4M10.5 16.5 12 18l1.5-1.5M6 12h3.5M8 10.5 9.5 12 8 13.5M18 12h-3.5M16 10.5 14.500 12l1.5 1.5', /router|enrutador|mikrotik|routerboard/i],
    firewall: ['Firewall', 3, 'M3 5h18v14H3ZM3 9.700h18M3 14.300h18M9 5v4.700M15 5v4.700M6 9.700v4.600M12 9.700v4.600M18 9.700v4.600M9 14.300V19M15 14.300V19', /firewall|cortafuego|fortigate|utm/i],
    switch: ['Switch', 4, 'M2 8h20v8H2ZM5.500 12h.01M9 12h.01M12.500 12h.01M16 12h3', /switch|conmutador/i],
    rack: ['Rack / gabinete', 4, 'M5 2h14v20H5ZM5 7h14M5 12h14M5 17h14M8 4.500h.01M8 9.500h.01M8 14.500h.01', /rack|gabinete|patch|panel de parcheo/i],
    ap: ['Punto de acceso', 5, 'M12 18h.01M8.500 14.500a5 5 0 0 1 7 0M5.500 11.500a9 9 0 0 1 13 0M2.500 8.500a13.500 13.500 0 0 1 19 0', /access point|punto de acceso|\bap\b|unifi|antena/i],
    servidor: ['Servidor', 5, 'M4 3h16v7H4ZM4 14h16v7H4ZM8 6.500h.01M8 17.500h.01M12 6.500h5M12 17.500h5', /servidor|server|\bnas\b/i],
    nvr: ['NVR / DVR', 5, 'M2 7h20v10H2ZM6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12h5', /\bnvr\b|\bdvr\b|grabador/i],
    camara: ['Cámara', 6, 'M3 6h12v8H3ZM15 9l6-3v8l-6-3M8 14v5M4 19h8', /c[aá]mara|cctv/i],
    pc: ['Computadora', 6, 'M3 4h18v12H3ZM9 20h6M12 16v4', /\bpc\b|computadora|laptop|estaci[oó]n/i],
    telefono: ['Teléfono IP', 6, 'M7 2h10v20H7ZM10 5h4M10 10h.01M14 10h.01M10 13.500h.01M14 13.500h.01M10 17h.01M14 17h.01', /tel[eé]fono|voip/i],
    impresora: ['Impresora', 6, 'M7 8V3h10v5M3 8h18v9h-4M7 17H3V8M7 13h10v8H7Z', /impresora|multifuncional/i],
    punto: ['Punto de red', 6, 'M4 4h16v16H4ZM8 9h8v6h-2v2h-4v-2H8Z', /punto|toma|jack/i],
    medidor: ['Medidor / red eléctrica', 1, 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM13 6.500 9 12.500h6l-4 5', /medidor|contador|acometida/i],
    paneles: ['Paneles solares', 1, 'M5 5h14l3 12H2ZM12 5v12M3.500 11h17M12 17v4M8 21h8', /panel(es)? solar|fotovolt/i],
    inversor: ['Inversor', 3, 'M4 3h16v18H4ZM7 9c1.700-3 3.300-3 5 0s3.300 3 5 0M8 16h8', /inversor|inverter/i],
    bateria: ['Banco de baterías', 4, 'M3 7h18v12H3ZM7 7V4M17 7V4M6 13h4M14 13h4M16 11v4', /bater[ií]a/i],
    ups: ['UPS', 4, 'M6 2h12v20H6ZM13 7l-3 5h4l-3 5', /\bups\b|respaldo/i],
    tablero: ['Tablero eléctrico', 4, 'M4 2h16v20H4ZM8 7h3M13 7h3M8 11h3M13 11h3M8 15h3M13 15h3', /tablero|centro de carga/i],
    otro: ['Otro equipo', 6, 'M4 6h16v12H4ZM8 12h8', /$^/]
  };
  const ENLACES = { 'Cobre': ['#1F3A5F', 2, ''], 'Fibra': ['#B45309', 2.5, '14 3 3 3'], 'Inalámbrico': ['#475569', 2, '3 5'], 'Eléctrico': ['#9B1C1C', 2.5, '9 4'], 'Telefonía': ['#0B6B57', 2, '7 3'] };
  /* Librería: a los tipos básicos se suman los de iconos.js. INFO: [categoría, palabras, prefijo]. */
  const INFO = {}, llano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const PROPIOS = Object.keys(TIPOS);
  PROPIOS.forEach(k => { INFO[k] = ICONOS.BASE[k]; });
  Object.entries(ICONOS.MAS).forEach(([k, [n, cat, niv, d, pal, pre]]) => { TIPOS[k] = [n, niv, d, /$^/]; INFO[k] = [cat, pal, pre]; });
  const indice = Object.keys(TIPOS).map(k => [k, llano([TIPOS[k][0], INFO[k][1], INFO[k][0]].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]);
  /* Cada palabra escrita debe coincidir con el inicio de alguna palabra del ícono. Primero, los que coinciden en el nombre. */
  function buscar(q) {
    const w = llano(q).split(/[^a-z0-9]+/).filter(Boolean), nom = k => llano(TIPOS[k][0]);
    return indice.filter(([, p]) => w.every(x => p.some(y => y.startsWith(x)))).map(x => x[0]).sort((a, b) => w.every(x => nom(b).includes(x)) - w.every(x => nom(a).includes(x)));
  }
  const esEnergia = t => INFO[t][0] === 'Energía';
  /* El nombre exacto de un ícono gana; luego, las reglas generales; al final, alguna palabra clave. */
  function detectar(t) {
    const x = llano(t).trim(); if (!x) return 'otro';
    const e = Object.keys(TIPOS).find(k => llano(TIPOS[k][0]) === x) || PROPIOS.find(k => TIPOS[k][3].test(t)); if (e) return e;
    const w = x.split(/[^a-z0-9]+/).filter(p => p.length > 3);
    return indice.find(([, p]) => w.some(y => p.includes(y)))?.[0] || 'otro';
  }
  const icono = (t, n = 24) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TIPOS[t][2]}"/></svg>`;
  const corta = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const PASO = 140, NIVEL = 150;

  /* Árbol jerárquico: cada equipo debajo de aquel al que se conecta. */
  function ordenar(m) {
    const N = new Map(m.nodos.map(n => [n.id, n])), ady = new Map(m.nodos.map(n => [n.id, []]));
    m.enlaces.forEach(e => { if (N.has(e.a) && N.has(e.b)) { ady.get(e.a).push(e.b); ady.get(e.b).push(e.a); } });
    const nivel = id => TIPOS[N.get(id).tipo][1], visto = new Set(), solos = [];
    let x0 = 90, fondo = 60;
    [...N.keys()].sort((a, b) => nivel(a) - nivel(b)).forEach(raiz => {
      if (visto.has(raiz)) return;
      if (!ady.get(raiz).length) { visto.add(raiz); solos.push(N.get(raiz)); return; }
      const hijos = new Map(), cola = [raiz]; visto.add(raiz);
      while (cola.length) { const a = cola.shift(), h = []; ady.get(a).forEach(b => { if (!visto.has(b)) { visto.add(b); h.push(b); cola.push(b); } }); hijos.set(a, h.sort((p, q) => nivel(p) - nivel(q))); }
      const poner = (id, x, y) => {
        const n = N.get(id), h = hijos.get(id); n.y = y; fondo = Math.max(fondo, y);
        if (!h.length) { n.x = x; return PASO; }
        /* Muchos equipos finales: varias filas alternadas para no estirar el mapa. */
        const hojas = h.filter(i => !hijos.get(i).length), ramas = h.filter(i => hijos.get(i).length), H = hojas.length, [filas, ancho] = H > 20 ? [4, 46] : H > 10 ? [3, 54] : H > 5 ? [2, 78] : [1, PASO];
        let w = 0; const xs = [];
        ramas.forEach(i => { w += poner(i, x + w, y + NIVEL); xs.push(N.get(i).x); });
        hojas.forEach((i, k) => { const o = N.get(i); o.x = x + w; o.y = y + NIVEL + k % filas * 115; fondo = Math.max(fondo, o.y); xs.push(o.x); w += ancho; });
        w += H ? PASO - ancho : 0;
        n.x = (Math.min(...xs) + Math.max(...xs)) / 2;
        return Math.max(w, PASO);
      };
      x0 += poner(raiz, x0, 60) + 20;
    });
    const y1 = solos.length === N.size ? 60 : fondo + NIVEL;
    solos.forEach((n, i) => { n.x = 90 + i % 6 * PASO; n.y = y1 + Math.floor(i / 6) * 130; });
    m.nodos.forEach(n => { n.x = Math.round(n.x); n.y = Math.round(n.y); });
  }

  const alto = m => m.fondo ? Math.round(1000 * m.fondo.h / m.fondo.w) : 0;
  const lineas = n => [corta(n.n || TIPOS[n.tipo][0], 20) + (+n.cant > 1 ? ' ×' + n.cant : ''), n.ip, corta(n.det, 22)].filter(Boolean);
  const pie = n => 32 + lineas(n).length * 14;

  /* Con puerto de salida y de llegada, la conexión se lee en dos renglones. */
  const rotulos = et => { if (!et) return []; const [a, ...b] = et.split('→').map(x => x.trim()); return b.length ? [a && 'Sale: ' + a, 'Llega: ' + b.join(' ')].filter(Boolean) : [corta(et, 22)]; };
  function enlace(m, e) {
    const A = m.nodos.find(n => n.id === e.a), B = m.nodos.find(n => n.id === e.b); if (!A || !B) return '';
    const [s, i] = A.y <= B.y ? [A, B] : [B, A], dy = i.y - s.y, [c, w, d] = ENLACES[e.tipo] || ENLACES.Cobre;
    let p, lx, ly;
    if (m.fondo) { p = `M${s.x} ${s.y}L${i.x} ${i.y}`; lx = (s.x + i.x) / 2; ly = (s.y + i.y) / 2; }
    else if (dy > pie(s) + 34) { const y1 = s.y + pie(s), md = Math.min(s.y + 84, i.y - 34); p = `M${s.x} ${y1}V${md}H${i.x}V${i.y - 26}`; lx = i.x; ly = i.y - 37; }
    else if (Math.abs(A.x - B.x) > PASO * 1.5) { lx = (A.x + B.x) / 2; ly = Math.min(A.y, B.y) - 34; p = `M${A.x} ${A.y - 26}Q${lx} ${ly - 18} ${B.x} ${B.y - 26}`; ly += 4; }
    else { p = `M${A.x} ${A.y}L${B.x} ${B.y}`; lx = (A.x + B.x) / 2; ly = (A.y + B.y) / 2 - 7; }
    return [`<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''} stroke-linejoin="round"/>`,
      rotulos(e.et).map((t, k, l) => `<text x="${lx}" y="${ly + 4 - (l.length - 1 - k) * 12}" text-anchor="middle" font-size="10.5" fill="${c}" stroke="#fff" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${esc(corta(t, 42))}</text>`).join('')];
  }

  function interior(m, sel) {
    const L = m.enlaces.map(e => enlace(m, e)).filter(Boolean);
    return (m.fondo ? `<image href="${esc(m.fondo.src)}" x="0" y="0" width="1000" height="${alto(m)}"/>` : '') + L.map(l => l[0]).join('') +
      m.nodos.map(n => `<g data-n="${esc(n.id)}" tabindex="${sel === undefined ? -1 : 0}" transform="translate(${n.x} ${n.y})"><rect x="-32" y="-26" width="64" height="52" rx="6" fill="${sel === n.id ? '#DCE6F2' : '#fff'}" stroke="#1F3A5F" stroke-width="${sel === n.id ? 3 : 1.4}"/><path d="${TIPOS[n.tipo][2]}" transform="translate(-16.800 -16.800) scale(1.4)" fill="none" stroke="#1F3A5F" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>` +
        lineas(n).map((t, i) => `<text y="${41 + i * 14}" text-anchor="middle" font-size="${i ? 10.5 : 12}" font-weight="${i ? 400 : 700}" fill="${i ? '#475569' : '#14273F'}" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${esc(t)}</text>`).join('') + '</g>').join('') + L.map(l => l[1]).join('');
  }
  const FUENTE = 'font-family="Inter,Arial,sans-serif"';
  const lienzo = m => [Math.max(1000, ...m.nodos.map(n => n.x + 90)), Math.max(m.fondo ? alto(m) : 460, ...m.nodos.map(n => n.y + 90))];
  function caja(m) {
    const xs = m.nodos.map(n => n.x), ys = m.nodos.map(n => n.y);
    if (m.fondo) { xs.push(80, 920); ys.push(45, alto(m) - pie({ tipo: 'otro' }) - 10); }
    const x = Math.min(...xs) - 80, y = Math.min(...ys) - 60; 
    return [x, y, Math.max(...xs) + 80 - x, Math.max(...ys.concat(m.nodos.map(n => n.y + pie(n) - 46))) + 56 - y];
  }
  const svg = m => { const b = caja(m); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.join(' ')}" width="${b[2]}" height="${b[3]}" ${FUENTE} role="img" aria-label="${esc(m.t || 'Mapa de red')}">${interior(m)}</svg>`; };
  const leyenda = m => { const u = Object.keys(ENLACES).filter(k => m.enlaces.some(e => e.tipo === k)); return u.length ? '<div class="leyenda">' + u.map(k => { const [c, w, d] = ENLACES[k]; return `<span><svg width="38" height="8" aria-hidden="true"><path d="M0 4H38" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/></svg>${k}</span>`; }).join('') + '</div>' : ''; };

  /* ---- Mapa automático: se arma con las tablas del informe ---- */
  /* Columnas de cada tabla: nombre, IP, detalle y «conectado a». */
  const ORIGEN = {
    equipos: { n: 'n', ip: 'ip', det: 'mod', con: 'con', pto: 'pto' }, patch: { n: 'id', con: 'con' }, camaras: { n: 'id', ip: 'ip', det: 'ubi', con: 'con', tipo: () => 'camara' },
    inversores: { n: 'id', det: 'mod', tipo: f => f.tipo === 'UPS' ? 'ups' : 'inversor' }, strings: { n: 'id', con: 'inv', tipo: () => 'paneles' }, baterias: { n: 'id', det: 'mod', tipo: () => 'bateria' }
  };
  const igual = s => String(s ?? '').trim().toLowerCase(), sinPuerto = s => String(s ?? '').split('/')[0].trim();
  const tipoDe = f => f._i || [f.tipo, f.n, f.mod].map(detectar).find(t => t !== 'otro') || 'otro';
  /* «D-01, D-02, D-03» se abrevia «D-01 a D-03» si son seguidas. */
  function rango(v) {
    v = v.filter(Boolean); if (v.length < 3) return v.join(', ');
    const p = v.map(x => x.match(/^(.*?)(\d+)$/)); return p.every((x, i) => x && x[1] === p[0][1] && +x[2] === +p[0][2] + i) ? `${v[0]} a ${v[v.length - 1]}` : v.join(', ');
  }
  const boca = p => /^\d+$/.test(p) ? 'Puerto ' + p : p;
  /* Tramo: «Puerto 3 → Puerto 24 · D-03» (de dónde sale, a dónde llega, etiqueta). */
  const tramo = (a, b, id) => [b ? `${a ? boca(a) + ' ' : ''}→ ${boca(b)}` : a && boca(a), id].filter(Boolean).join(' · ');
  const DESTINO = { 'Telefonía': 'telefono', 'Cámaras': 'camara', 'Wi-Fi': 'ap' };
  /* Cables etiquetados: los que van al mismo lugar desde el mismo equipo o patch panel forman un solo destino. */
  function lista(r) {
    const t = v => String(v ?? '').trim();
    return !r.sec.includes('patch') ? [] : (r.patch || []).map(f => { const [con, ...p] = t(f.con).split('/').map(x => x.trim()); return { id: t(f.id), con, pto: p.join('/'), pan: t(f.panel), pp: t(f.pto), ubi: t(f.ubi), pd: t(f.ptod), serv: t(f.serv) || 'Datos', ip: t(f.ip) }; }).filter(x => x.con || x.pan);
  }
  function cables(r) {
    /* Un cable que alimenta varios puntos lo dice en su destino. */
    const rep = new Map((r.sec.includes('sinid') ? r.sinid || [] : []).filter(x => String(x.cab || '').trim() && INFORME.num(x.tot) > 1).map(x => [igual(x.cab), `${INFORME.num(x.ide) || 0} de ${INFORME.num(x.tot)} puntos`]));
    const g = new Map();
    lista(r).forEach(x => { const de = x.pan || x.con, k = [igual(de), igual(x.ubi), ...(x.serv === 'Datos' ? [] : [igual(x.serv)])].join('|'); if (!g.has(k)) g.set(k, { k: 'patch#' + k, con: de, ubi: x.ubi, serv: x.serv, l: [] }); g.get(k).l.push(x); });
    return [...g.values()].map(c => { const [x] = c.l, uno = c.l.length === 1; const ips = [...new Set(c.l.map(y => y.ip).filter(Boolean))]; return { ...c, ip: ips.length > 1 ? ips.length + ' IP' : ips[0] || '', et: uno ? tramo(x.pan ? x.pp : x.pto, x.pd, x.id) : c.l.length + ' cables', ids: rango(c.l.map(y => y.id)), det: uno && x.id && rep.has(igual(x.id)) ? rep.get(igual(x.id)) + ' ident.' : !uno ? rango(c.l.map(y => y.id)) : x.pan && x.con ? x.con + (x.pto ? ', ' + boca(x.pto).toLowerCase() : '') : '' }; });
  }
  /* Tramo de cada equipo hacia cada patch panel. */
  function subidas(r) {
    const g = new Map();
    lista(r).filter(x => x.pan && x.con && igual(x.pan) !== igual(x.con)).forEach(x => { const k = 'panel#' + igual(x.pan) + '|' + igual(x.con); if (!g.has(k)) g.set(k, { k, con: x.con, ubi: x.pan, l: [] }); g.get(k).l.push(x); });
    return [...g.values()].map(c => { const [x] = c.l, p = rango(c.l.map(y => y.pto)); return { ...c, serv: c.l.every(y => y.serv === x.serv) ? x.serv : 'Datos', et: c.l.length === 1 ? tramo(x.pto, x.pp, x.id) : / a /.test(p) ? 'Puertos ' + p : c.l.length + ' cables' }; });
  }
  function elementos(r, clave) {
    const l = [];
    Object.entries(ORIGEN).forEach(([id, o]) => {
      if (!r.sec.includes(id) || id === 'patch') return;
      const t = f => String(f ?? '').trim();
      let F = (r[id] || []).filter(f => t(f[o.n]) || t(f[o.det]) || (id === 'equipos' && (f._i || t(f.tipo))));
      if (id === 'camaras') {
        /* Más de 8 cámaras en un grabador se dibujan como un solo grupo. */
        const g = new Map(); F.forEach(f => { const k = igual(sinPuerto(f.con)); g.set(k, [...(g.get(k) || []), f]); });
        g.forEach((v, k) => { if (v.length > 8) { l.push({ k: 'camaras#' + k, tipo: 'camara', n: 'Cámaras', ip: '', det: '', cant: String(v.length), con: sinPuerto(v[0].con) }); F = F.filter(f => !v.includes(f)); } });
      }
      F.forEach(f => l.push({ k: id + '.' + clave(f), tipo: o.tipo ? o.tipo(f) : tipoDe(f), n: t(f[o.n]) || t(f.tipo) || t(f[o.det]), ip: t(f[o.ip]), det: t(f[o.n]) ? t(f[o.det]) : '', cant: '', con: sinPuerto(f[o.con]), todo: t(f[o.con]), pto: t(f[o.pto]), ptoe: id === 'equipos' ? t(f.ptoe) : '', etq: id === 'equipos' ? t(f.etq) : '', cam: id === 'camaras' }));
    });
    /* Oficinas y lugares a donde llegan los cables. Si el destino es un equipo de las tablas, no se repite. */
    const P = new Map(), eq0 = new Set(l.map(x => igual(x.n)));
    lista(r).forEach(x => { const k = igual(x.pan); if (k && !eq0.has(k)) P.set(k, [x.pan, (P.get(k)?.[1] || 0) + 1]); });
    P.forEach(([n, c], k) => l.push({ k: 'panel#' + k, tipo: 'patchpanel', n, ip: '', det: c + (c === 1 ? ' cable' : ' cables'), cant: '', con: '' }));
    const eq = new Set(l.map(x => igual(x.n))), C = cables(r).filter(c => !eq.has(igual(c.ubi)) || !c.ubi), por = new Map();
    C.forEach(c => por.set(igual(c.con), [...(por.get(igual(c.con)) || []), c]));
    por.forEach((v, k) => {
      if (v.length > 32) { const n = v.reduce((a, c) => a + c.l.length, 0); l.push({ k: 'patch#' + k, tipo: 'punto', n: v.length + ' destinos', ip: '', det: '', cant: '', con: v[0].con, et: n + ' cables' }); return; }
      v.forEach(c => l.push({ k: c.k, tipo: DESTINO[c.serv] || 'punto', serv: c.serv, n: c.ubi || 'Por identificar', ip: c.ip, det: c.det, cant: '', con: c.con, et: c.et }));
    });
    /* La IP anotada en el cable completa la del equipo al que llega, si no la tiene. */
    cables(r).filter(c => c.ip && c.ubi).forEach(c => { const x = l.find(y => !y.ip && !y.k.startsWith('patch#') && igual(y.n) === igual(c.ubi)); if (x) x.ip = c.ip; });
    /* Destino que no está en las tablas (Internet, un equipo que ya existía): también se dibuja. */
    const ya = new Set(l.map(x => igual(x.n)));
    l.concat(subidas(r).map(c => ({ k: 'patch#', con: c.con }))).forEach(x => {
      const cam = x.k.startsWith('camaras'), eq = x.k.startsWith('equipos'), ca = x.k.startsWith('patch#'), n = eq ? x.todo : x.con, k = igual(n);
      if (!k || !(cam || eq || ca) || ya.has(k) || ya.has(igual(x.con))) return;
      ya.add(k); l.push({ k: (cam ? 'grabador#' : 'externo#') + k, tipo: cam ? 'nvr' : detectar(n), n, ip: '', det: '', cant: '', con: '', externo: true });
    });
    return l;
  }
  const nombreDe = n => n.n || TIPOS[n.tipo][0];
  /* Pone el mapa al día con las tablas. Conserva lo agregado a mano, las posiciones movidas y los datos de cada conexión.
     n.k: fila de origen · n.ic: ícono elegido en el mapa · n.sin: sin conexión sugerida · e.au: conexión que viene de la tabla. */
  function sincronizar(m, r, uid, clave) {
    const antes = JSON.stringify([m.nodos, m.enlaces]), forma = () => JSON.stringify([m.nodos.map(n => n.id), m.enlaces.map(e => [e.a, e.b])]), f0 = forma();
    const L = elementos(r, clave).filter(x => !m.oc.includes(x.k) && !(x.externo && m.nodos.some(n => !n.k && igual(nombreDe(n)) === igual(x.n)))), claves = new Set(L.map(x => x.k)), nuevos = [];
    m.nodos = m.nodos.filter(n => !n.k || claves.has(n.k));
    L.forEach(x => {
      let n = m.nodos.find(n => n.k === x.k) || m.nodos.find(n => !n.k && igual(n.n) && igual(n.n) === igual(x.n));
      if (!n) { n = { id: uid(), x: 90, y: 60 }; m.nodos.push(n); nuevos.push(n); }
      Object.assign(n, { k: x.k, tipo: n.ic || x.tipo, n: x.n, ip: x.ip, det: x.det, cant: x.cant }); x.nodo = n;
    });
    const ids = new Map(m.nodos.map(n => [n.id, n])), viejos = m.enlaces.filter(e => e.au);
    m.enlaces = m.enlaces.filter(e => !e.au && ids.has(e.a) && ids.has(e.b));
    const par = (a, b) => m.enlaces.find(e => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id));
    const medio = (v, serv) => serv === 'Telefonía' ? serv : v?.tipo === 'Telefonía' && serv ? 'Cobre' : v?.tipo;
    const une = (x, p, sug) => {
      const wan = x.ptoe && TIPOS[p.tipo][1] <= 2 && [3, 4].includes(TIPOS[x.nodo.tipo][1]) && !/wan/i.test(x.ptoe), pto = x.et ?? tramo(x.pto, x.ptoe && boca(x.ptoe) + (wan ? ' (WAN)' : ''), x.etq); const y = par(p, x.nodo); if (y) { if (!y.au) y.au = x.k; if (pto) y.et = pto; return; }
      const v = viejos.find(e => e.au === x.k && e.a === p.id && e.b === x.nodo.id);
      m.enlaces.push({ a: p.id, b: x.nodo.id, tipo: medio(v, x.serv) || (esEnergia(p.tipo) && esEnergia(x.nodo.tipo) ? 'Eléctrico' : 'Cobre'), et: pto || (v?.pt ? '' : v?.et || ''), ...(pto && { pt: true }), sug: sug && v?.sug !== false, au: x.k });
    };
    L.filter(x => x.con && !(x.k.includes('#') && x.nodo.sin)).forEach(x => { const h = c => m.nodos.find(n => n !== x.nodo && igual(nombreDe(n)) === igual(c)), p = (x.todo && h(x.todo)) || h(x.con); if (p) une(x, p, false); });
    /* Cable etiquetado entre dos equipos de las tablas: pone su etiqueta en la conexión, o la crea. */
    subidas(r).concat(cables(r).filter(c => c.ubi)).forEach(c => {
      const h = q => m.nodos.find(n => !/^patch#/.test(n.k || '') && igual(nombreDe(n)) === igual(q)), p = h(c.con), q = h(c.ubi); if (!p || !q || p === q) return;
      const y = par(p, q), id = c.l.length > 1 ? c.ids : c.l[0].id;
      if (y) { if (!y.et || c.et.startsWith(y.et)) y.et = c.et; else if (id && !y.et.includes(id)) y.et += ' · ' + id; y.pt = true; return; }
      const v = viejos.find(e => e.au === c.k); m.enlaces.push({ a: p.id, b: q.id, tipo: medio(v, c.serv) || 'Cobre', et: c.et, pt: true, sug: false, au: c.k });
    });
    L.filter(x => !x.con && !x.nodo.sin).forEach(x => {
      const n = x.nodo, niv = TIPOS[n.tipo][1];
      if (m.enlaces.some(e => { return e.b === n.id ? TIPOS[ids.get(e.a).tipo][1] <= niv : e.a === n.id && TIPOS[ids.get(e.b).tipo][1] < niv; })) return;
      const p = m.nodos.filter(o => { const v = TIPOS[o.tipo][1]; return o !== n && v < niv && (v <= 4 || (n.tipo === 'camara' && o.tipo === 'nvr')) && !['rack'].includes(o.tipo) && esEnergia(o.tipo) === esEnergia(n.tipo); }).sort((a, b) => TIPOS[b.tipo][1] - TIPOS[a.tipo][1])[0];
      if (p) une(x, p, true);
    });
    if (forma() !== f0) {
      if (!m.mano && !m.fondo) ordenar(m);
      else nuevos.forEach(n => {
        const e = m.enlaces.find(e => e.b === n.id), p = e && !nuevos.includes(ids.get(e.a)) ? ids.get(e.a) : null, otros = m.nodos.filter(o => o !== n && !(nuevos.includes(o) && nuevos.indexOf(o) > nuevos.indexOf(n)));
        const y0 = p ? p.y + NIVEL : Math.max(60, ...otros.map(o => o.y)), x0 = p ? p.x : 90;
        for (let i = 0; ; i++) { n.x = x0 + i % 12 * PASO; n.y = y0 + Math.floor(i / 12) * NIVEL; if (!otros.some(o => Math.abs(o.x - n.x) < 100 && Math.abs(o.y - n.y) < 90)) break; }
      });
      if (nuevos.length && m.nodos.length > 9) m.ancha = true;
    }
    return JSON.stringify([m.nodos, m.enlaces]) !== antes;
  }
  return { cables, esc, TIPOS, INFO, ENLACES, ORIGEN, buscar, detectar, tipoDe, esEnergia, icono, elementos, sincronizar, ordenar, interior, lienzo, svg, leyenda, FUENTE };
})();

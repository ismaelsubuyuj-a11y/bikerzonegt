/* Área de trabajo: mapa, herramientas y panel. */
(async () => {
  const R = RED, S = R.S, panel = $('#panel'), cuerpo = $('#cuerpo'), T = R.TIPOS;
  let map, proyectos = [], P = null, tab = 'red', sel = null, modo = null, editar = false, filtro = '', capas = { color: 'fibra', codigos: true, postes: true };
  try { capas = { ...capas, ...JSON.parse(localStorage.getItem('fibra-capas') || '{}') }; } catch (e) {}
  const cLineas = L.layerGroup(), cPuntos = L.layerGroup(), cGuia = L.layerGroup(), cYo = L.layerGroup(), marcas = new Map();

  /* ----- Guardado ----- */
  let enCurso = 0, tocar;
  async function guardar(fn) {
    enCurso++; estado('Guardando…');
    try { const r = await fn(); clearTimeout(tocar); tocar = setTimeout(() => P && sb.from('proyectos').update({ updated_at: new Date().toISOString() }).eq('id', P.id).then(() => {}), 2500); if (!--enCurso) estado('Guardado'); return r; }
    catch (e) { enCurso--; estado('Sin guardar', true); aviso(error(e), { mal: true }); return null; }
  }
  const estado = (t, mal) => { const e = $('#estado'); e.textContent = t; e.className = mal ? 'mal' : ''; };
  const pedir = async q => { const { data, error: e } = await q; if (e) throw e; return data; };
  const insertar = (tabla, fila) => pedir(sb.from(tabla).insert(fila).select().single());
  const cambiar = async (tabla, x, c) => { Object.assign(x, await pedir(sb.from(tabla).update(c).eq('id', x.id).select().single())); return x; };
  async function leerRed(codigo) {
    const de = t => todas(() => sb.from(t).select('*').eq('proyecto', codigo).order('created_at').order('id'));
    const [puntos, tramos] = await Promise.all([de('puntos_fibra'), de('tramos_fibra')]); R.cargar({ proyecto: codigo, puntos, tramos });
  }

  /* ----- Dibujo ----- */
  const colorLinea = t => capas.color === 'estado' ? { planificado: '#64748B', en_obra: '#F59E0B', instalado: '#16A34A' }[t.estado] || '#64748B' : R.COLOR_FIBRA[t.tipo_fibra] || '#334155';
  const ll = pts => pts.map(p => [p.lat, p.lng]);
  const op = () => { let o = {}; try { o = JSON.parse(localStorage.getItem('fibra-pot-' + S.proyecto) || '{}'); } catch (e) {} return { ont: '', margen: 3, nap: {}, ...o }; };
  const guardarOp = o => { try { localStorage.setItem('fibra-pot-' + S.proyecto, JSON.stringify(o)); } catch (e) {} };
  function dibujar() {
    R.indexar(); cLineas.clearLayers(); cPuntos.clearLayers(); cGuia.clearLayers(); marcas.clear();
    const cl = sel?.t === 'p' && R.punto(sel.id), senal = !modo && cl?.tipo === 'cliente' ? R.potencia(cl, op()) : null, activos = new Set(senal?.ok ? senal.tramos.map(t => t.id) : []);
    S.tramos.forEach(t => {
      const l = R.linea(t); if (!l) return; const s = sel?.t === 't' && sel.id === t.id, on = s || activos.has(t.id);
      L.polyline(ll(l), { color: '#fff', weight: on ? 9 : 6, opacity: on ? 1 : .75, interactive: false }).addTo(cLineas);
      L.polyline(ll(l), { color: colorLinea(t), weight: on ? 5 : 3.5, dashArray: t.estado === 'instalado' ? null : t.estado === 'en_obra' ? '14 6' : '6 7' }).addTo(cLineas);
      if (activos.has(t.id)) { const i = senal.tramos.indexOf(t), va = senal.pasos[i].nodo.id === t.desde_id; L.polyline(ll(va ? l : [...l].reverse()), { color: '#FDE047', weight: 3, className: 'pulso', interactive: false }).addTo(cLineas); }
      L.polyline(ll(l), { color: '#000', opacity: 0, weight: 20 }).on('click', e => { L.DomEvent.stop(e); modo ? clicMapa(e.latlng) : elegir('t', t.id); }).addTo(cLineas);
    });
    const pot = !modo && tab === 'pot' && !sel ? op() : null;
    S.puntos.forEach(p => {
      if (p.tipo === 'poste' && !capas.postes && !modo) return;
      const s = sel?.t === 'p' && sel.id === p.id, m = modo?.k === 'mover' && modo.id === p.id, en = [modo?.desde?.id, modo?.hasta?.id, modo?.origen?.id].includes(p.id) || modo?.naps?.some(n => n.id === p.id);
      const c = pot && p.tipo === 'cliente' ? ' p-' + R.potencia(p, pot).clase : '';
      const k = L.marker([p.lat, p.lng], { draggable: m, keyboard: true, alt: `${T[p.tipo].nombre} ${p.codigo}`, title: `${p.codigo} · ${T[p.tipo].nombre}`, zIndexOffset: s || m || en ? 2000 : p.tipo === 'poste' ? -500 : p.tipo === 'reserva' ? 300 : 0,
        icon: L.divIcon({ className: `pin t-${p.tipo} e-${p.estado || 'planificado'}${s || m || en ? ' sel' : ''}${c}`, iconSize: p.tipo === 'poste' ? [24, 24] : [32, 32], html: `<i style="--c:${T[p.tipo].color}">${ICO[p.tipo]}</i><span>${esc(p.codigo)}</span>` }) })
        .on('click', () => clicPunto(p)).on('dragend', e => mover(p, e.target.getLatLng())).addTo(cPuntos);
      marcas.set(p.id, k);
    });
    guia();
  }
  function guia() {
    const m = modo; if (!m) return;
    const raya = pts => pts.length > 1 && [['#fff', 7], ['#0F2747', 3.5]].forEach(([c, w]) => L.polyline(ll(pts), { color: c, weight: w, dashArray: w < 5 ? '4 8' : null, interactive: false }).addTo(cGuia));
    if (m.k === 'conectar' && m.desde) { raya([m.desde, ...m.pasos, m.hasta].filter(Boolean)); pasos(m.pasos); }
    if (m.k === 'ruta') { raya([m.desde, ...m.pasos, m.hasta]); pasos(m.pasos); }
    if (m.k === 'medir') { raya(m.pasos); pasos(m.pasos); }
    if (m.k === 'troncal' && m.origen) { raya([m.origen, ...m.naps.flatMap((n, i) => [...m.rutas[i], n]), ...m.pasos]); m.rutas.forEach(pasos); pasos(m.pasos); }
  }
  /* Los pasos se arrastran para ajustar y se tocan para quitar */
  const pasos = lista => lista.forEach((x, i) => L.marker([x.lat, x.lng], { draggable: true, zIndexOffset: 3000, title: `Paso ${i + 1}: arrastre para mover, toque para quitar`, icon: L.divIcon({ className: 'paso', html: `<b>${i + 1}</b>`, iconSize: [26, 26] }) })
    .on('dragend', e => { const g = e.target.getLatLng(); lista[i] = { lat: g.lat, lng: g.lng }; refrescar(); }).on('click', () => { lista.splice(i, 1); refrescar(); }).addTo(cGuia));
  const refrescar = () => { dibujar(); pintar(); };

  /* ----- Panel ----- */
  const boton = (a, txt, o = {}) => `<button type="button" class="btn ${o.c || ''}" data-a="${a}"${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.d ? ' disabled' : ''}>${o.i ? ICO[o.i] : ''}${txt}</button>`;
  const campo = (id, txt, v, o = {}) => `<label class="cp${o.mitad ? ' m' : ''}">${txt}<input id="${id}" type="${o.t || 'text'}" value="${esc(v ?? '')}"${o.t === 'number' ? ` min="${o.min ?? 0}" step="${o.paso || 1}" inputmode="decimal"` : ' maxlength="300"'}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}></label>`;
  const lista = (id, txt, ops, v, o = {}) => `<label class="cp${o.mitad ? ' m' : ''}">${txt}<select id="${id}"${o.d ? ' disabled' : ''}>${ops.map(([k, t, no]) => `<option value="${esc(k)}"${String(k) === String(v ?? '') ? ' selected' : ''}${no ? ' disabled' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const marcar = (id, txt, v) => `<label class="ck"><input id="${id}" type="checkbox"${v ? ' checked' : ''}><span>${txt}</span></label>`;
  const opFibra = () => S.tipos.map(t => [t.codigo, t.nombre]), opHilos = n => [...new Set([...R.HILOS, n].filter(Boolean))].sort((a, b) => a - b).map(h => [h, h === 1 ? '1 hilo' : h + ' hilos']), opEstado = Object.entries(R.ESTADOS);
  const chip = n => { const h = R.hilo(n); return `<span class="hilo"><i style="background:${h.hex}"></i>${n} ${h.nombre}${n > 12 ? ` · tubo ${h.tubo}` : ''}</span>`; };
  const cab = (t, sub, atras = 'cerrar') => `<header class="p-cab"><button type="button" class="ic" data-a="${atras}" aria-label="Volver">${ICO.atras}</button><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div></header>`;
  const fibraDefecto = c => S.tipos.some(t => t.codigo === c) ? c : S.tipos[0]?.codigo;
  const V = id => { const e = $('#' + id); return e ? e.type === 'checkbox' ? e.checked : e.value.trim() : undefined; };
  const N = id => { const v = V(id); return v === undefined || v === '' || isNaN(v) ? null : Number(v); };
  const segmento = (v, d) => `<div class="seg" role="group" aria-label="Estado">${opEstado.map(([k, t]) => `<button type="button" data-a="estado" data-v="${k}" aria-pressed="${(v || 'planificado') === k}"${d ? ' disabled' : ''}>${t}</button>`).join('')}</div>`;

  function pintar() {
    document.body.dataset.modo = modo?.k || ''; $$('#herr [data-m]').forEach(b => b.setAttribute('aria-pressed', String(modo?.k === b.dataset.m)));
    $('#tabs').hidden = !!(modo || sel); $$('#tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === tab)));
    cuerpo.innerHTML = modo ? M[modo.k]() : sel ? (sel.t === 'p' ? verPunto(R.punto(sel.id)) : verTramo(R.tramo(sel.id))) : { red: verRed, mat: verMat, pot: verPot }[tab]();
  }
  const fila = p => `<button type="button" class="el" data-a="ver" data-v="${p.id}"><i style="--c:${T[p.tipo].color}">${ICO[p.tipo]}</i><span><b>${esc(p.codigo)}</b><small>${esc(detalleCorto(p))}</small></span><em class="pt e-${p.estado || 'planificado'}" title="${R.ESTADOS[p.estado || 'planificado']}"></em></button>`;
  function detalleCorto(p) {
    if (p.tipo === 'nap') return `${R.libres(p).length} de ${R.salidas(p.balanceador)} puertos libres`;
    if (p.tipo === 'cliente') return p.nap_id ? `${R.punto(p.nap_id)?.codigo || 'Sin NAP'} · puerto ${p.puerto ?? '–'}` : 'Sin caja NAP';
    if (p.tipo === 'olt') return R.modelo(p)?.nombre || 'Modelo sin definir';
    if (p.tipo === 'reserva') return `${num(p.metros_reserva)} m${p.poste_id ? ' en ' + (R.punto(p.poste_id)?.codigo || '') : ''}`;
    if (p.splitter) return 'Divisor ' + p.splitter;
    return p.notas || T[p.tipo].largo;
  }
  function verRed() {
    if (!S.puntos.length) return `<div class="vacio"><b>Este desplaze está vacío</b><p>Agregue la OLT, los postes y las cajas NAP. Después conéctelos sobre el mapa.</p>${boton('modo', 'Agregar elemento', { c: 'pri', v: 'poner', i: 'mas' })}</div>`;
    const a = R.avance();
    return `<div class="av-g"><div><b>${a.pct}%</b> instalado<small>${a.hechos} de ${a.total}</small></div><progress max="100" value="${a.pct}" aria-label="Avance"></progress></div>` +
      Object.keys(T).map(k => { const l = R.deTipo(k); return l.length ? `<details class="gr"${l.length < 13 && k !== 'poste' ? ' open' : ''}><summary>${T[k].plural}<span>${l.length}</span></summary>${l.map(fila).join('')}</details>` : ''; }).join('') +
      (S.tramos.length ? `<details class="gr"><summary>Tramos de fibra<span>${S.tramos.length}</span></summary>${S.tramos.map(filaTramo).join('')}</details>` : '');
  }
  const nombreTramo = t => `${R.punto(t.desde_id)?.codigo || '–'} → ${R.punto(t.hasta_id)?.codigo || '–'}`;
  const filaTramo = t => `<button type="button" class="el" data-a="verTramo" data-v="${t.id}"><i class="ln" style="--c:${colorLinea(t)}"></i><span><b>${esc(nombreTramo(t))}</b><small>${num(t.longitud_m)} m · ${t.hilos} ${t.hilos === 1 ? 'hilo' : 'hilos'}</small></span><em class="pt e-${t.estado || 'planificado'}" title="${R.ESTADOS[t.estado] || ''}"></em></button>`;
  const dato = (t, v) => v === null || v === undefined || v === '' ? '' : `<div><dt>${t}</dt><dd>${v}</dd></div>`;

  function verPunto(p) {
    if (!p) { sel = null; return verRed(); }
    if (editar) return cab(`Editar ${esc(p.codigo)}`, T[p.tipo].largo, 'noEditar') + `<form id="f-punto" class="fm">${campo('e-codigo', 'Código', p.codigo)}${campos(p.tipo, p)}<p class="mal" id="e-mal" role="alert"></p><div class="fila-b">${boton('noEditar', 'Cancelar')}<button class="btn pri">Guardar</button></div></form>`;
    const ts = R.tramosDe(p.id), g = `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
    return cab(esc(p.codigo), T[p.tipo].largo) + segmento(p.estado) + ({ nap: detNap, odf: detOdf, switch: detOdf, cliente: detCliente, poste: detPoste }[p.tipo]?.(p) || '') +
      `<dl class="dt">${dato('Modelo', p.tipo === 'olt' ? esc(R.modelo(p)?.nombre || 'Sin definir') : '')}${dato('Divisor interno', esc(p.splitter || ''))}${dato('Altura', p.altura_m != null ? p.altura_m + ' m' : '')}${dato('Capacidad', p.capacidad)}${dato('Reserva', p.metros_reserva != null ? num(p.metros_reserva) + ' m' : '')}${dato('Poste', p.poste_id ? esc(R.punto(p.poste_id)?.codigo || '') : '')}${dato('Reserva de entrada', p.metros_entrada != null ? num(p.metros_entrada) + ' m' : '')}${dato('Reserva de salida', p.metros_salida != null ? num(p.metros_salida) + ' m' : '')}${dato('Notas', esc(p.notas || ''))}${dato('Coordenadas', `<button type="button" class="lk" data-a="copiar" data-v="${g}">${g}</button>`)}</dl>` +
      (ts.length ? `<h3>Tramos conectados</h3>${ts.map(filaTramo).join('')}` : '') +
      `<div class="acc">${['olt', 'odf', 'switch', 'mufa', 'nap'].includes(p.tipo) ? boton('conectarDe', 'Conectar', { v: p.id, i: 'conectar' }) : ''}${boton('editar', 'Editar', { i: 'lapiz' })}${boton('mover', 'Mover', { v: p.id, i: 'mover' })}<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${g}">${ICO.calle}Street View</a><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${g}">${ICO.ir}Cómo llegar</a>${boton('borrar', 'Eliminar', { c: 'rojo', i: 'borrar' })}</div>`;
  }
  function detNap(p) {
    const { saltos, origen } = R.cadena(p), e = saltos.at(-1), usa = e ? R.consumidos(e.tramo) : [], sigue = e ? R.fibrasDe(e.tramo).filter(f => !usa.includes(f)) : [];
    return `<h3>Fibra de entrada</h3>` + (e ? `<div class="flujo"><b>${esc(origen?.codigo || '–')}</b>${saltos.map(s => `<i style="--c:${R.consumidos(s.tramo)[0] ? R.hilo(R.consumidos(s.tramo)[0]).hex : '#14B8A6'}"></i><b${s.destino.id === p.id ? ' class="on"' : ''}>${esc(s.destino.codigo)}</b>`).join('')}</div>${usa.length ? `<p class="hs">Queda aquí: ${usa.map(chip).join('')}</p>` : ''}${usa.length && sigue.length ? `<details class="hs"><summary>${sigue.length} hilos continúan</summary>${sigue.map(chip).join('')}</details>` : ''}` : '<p class="nota">Sin fibra de entrada. Use «Troncal» o «Conectar».</p>') +
      `<h3>Puertos <span>${R.libres(p).length} libres de ${R.salidas(p.balanceador)} · divisor ${esc(p.balanceador || '1x8')}</span></h3><div class="puertos">${R.puertos(p).map(x => x.cliente ? `<button type="button" class="oc" data-a="ver" data-v="${x.cliente.id}"><b>${x.n}</b>${esc(x.cliente.codigo)}</button>` : `<button type="button" data-a="clienteEn" data-v="${p.id}|${x.n}" title="Agregar cliente en el puerto ${x.n}"><b>${x.n}</b>Libre</button>`).join('')}</div>`;
  }
  function detOdf(p) {
    const ts = R.tramosDe(p.id).filter(t => !t.continua_de && R.punto(R.otro(t, p.id))?.tipo !== 'olt'); if (!ts.length) return '<p class="nota">Sin salidas. Use «Troncal» para llevar fibra a las cajas NAP.</p>';
    if (p.splitter) return `<h3>Salidas <span>${ts.length} de ${R.salidas(p.splitter)} usadas</span></h3>`;
    return '<h3>Distribución de hilos</h3>' + ts.map(t => `<details class="gr"><summary>Hacia ${esc(R.punto(R.otro(t, p.id))?.codigo)}<span>${t.hilos} hilos</span></summary><table class="hl">${R.fibrasDe(t).map(f => `<tr><td>${chip(f)}</td><td>${esc(R.destinoHilo(t, f)?.codigo || 'Libre')}</td></tr>`).join('')}</table></details>`).join('');
  }
  function detCliente(p) {
    const n = R.punto(p.nap_id), r = R.potencia(p, op()), t = n && acometida(p, n);
    return `<div class="pot ${r.clase}"><span>${r.ok ? `<b>${r.rx.toFixed(1)}</b> dBm` : '<b>–</b>'}</span><div><strong>${r.estado}</strong><p>${r.texto}</p></div></div>` + (r.ok ? `<details class="gr"><summary>Recorrido de la señal<span>${num(r.metros)} m</span></summary><table class="hl sg"><tr><th>Elemento</th><th>Pérdida</th><th>Potencia</th></tr>${r.pasos.map((s, i) => `<tr><td>${esc(s.nodo.codigo)}<small>${i ? num(s.metros) + ' m de fibra' : 'Salida'}</small></td><td>${i ? (s.fibra + s.caja).toFixed(2) + ' dB' : ''}</td><td>${s.sale.toFixed(1)}</td></tr>`).join('')}</table></details>` : '') +
      `<dl class="dt">${dato('Caja NAP', n ? `<button type="button" class="lk" data-a="ver" data-v="${n.id}">${esc(n.codigo)}</button> · puerto ${p.puerto ?? '–'}` : 'Sin asignar')}${dato('Acometida', (p.hilos_acometida === 2 ? 'Dúplex' : 'Monofibra') + (p.fibra_acometida ? ' · ' + esc(R.tipoFibra(p.fibra_acometida)?.nombre || p.fibra_acometida) : ''))}</dl>` + (n ? boton('acometida', t ? 'Ajustar recorrido de la acometida' : 'Trazar acometida', { v: p.id, i: 'troncal', c: 'ancho' }) : '');
  }
  function detPoste(p) {
    const ts = S.tramos.filter(t => R.linea(t)); if (!ts.length) return '';
    return `<details class="gr"><summary>Fibra que pasa por este poste<span>${ts.filter(t => pasa(t, p)).length}</span></summary>${ts.map(t => `<label class="ck"><input type="checkbox" data-pasa="${t.id}"${pasa(t, p) ? ' checked' : ''}><span>${esc(nombreTramo(t))}<small>${t.hilos} hilos · ${num(t.longitud_m)} m</small></span></label>`).join('')}</details>`;
  }
  const pasa = (t, p) => (t.ruta || []).some(q => q.poste_id === p.id);
  const acometida = (c, n) => S.tramos.find(t => (t.desde_id === n.id && t.hasta_id === c.id) || (t.desde_id === c.id && t.hasta_id === n.id));

  function verTramo(t) {
    if (!t) { sel = null; return verRed(); }
    const nap = R.napDe(t), usa = R.consumidos(t);
    if (editar) {
      const a = R.punto(t.desde_id), b = R.punto(t.hasta_id), cable = nap && (nap === a?.id ? b : a), us = cable ? R.usados(cable, t.id) : [];
      return cab('Editar tramo', esc(nombreTramo(t)), 'noEditar') + `<form id="f-tramo" class="fm">${lista('t-fibra', 'Tipo de fibra', opFibra(), t.tipo_fibra)}${lista('t-hilos', t.fibras ? 'Hilos (vienen del cable anterior)' : 'Hilos del cable', opHilos(t.hilos), t.hilos, { d: !!t.fibras })}${usa.length === 1 ? lista('t-hilo', 'Hilo que entra a la caja NAP', R.fibrasDe(t).map(k => [k, `${k} · ${R.hilo(k).nombre}${us.includes(k) ? ' (en uso)' : ''}`, us.includes(k)]), t.hilo_nap || usa[0]) : ''}${campo('t-metros', 'Longitud (m)', t.longitud_m, { t: 'number' })}<p class="nota">Según el mapa: ${num(R.longitud(R.linea(t)))} m con holgura.</p>${campo('t-notas', 'Notas', t.notas)}<p class="mal" id="e-mal" role="alert"></p><div class="fila-b">${boton('noEditar', 'Cancelar')}<button class="btn pri">Guardar</button></div></form>`;
    }
    return cab(esc(nombreTramo(t)), 'Tramo de fibra') + segmento(t.estado) + `<dl class="dt">${dato('Fibra', `<i class="mu" style="background:${R.COLOR_FIBRA[t.tipo_fibra] || '#334155'}"></i>${esc(R.tipoFibra(t.tipo_fibra)?.nombre || t.tipo_fibra)}`)}${dato('Hilos', t.hilos)}${dato('Longitud', num(t.longitud_m) + ' m')}${dato('Postes en el recorrido', (t.ruta || []).filter(q => q.poste_id).length || '')}${dato('Puerto PON', t.puerto_pon)}${dato('Entra a la NAP', usa.map(chip).join(''))}${dato('Notas', esc(t.notas || ''))}</dl>` +
      `<div class="acc">${boton('ruta', 'Ajustar recorrido', { v: t.id, i: 'troncal' })}${boton('editar', 'Editar', { i: 'lapiz' })}${boton('borrar', 'Eliminar', { c: 'rojo', i: 'borrar' })}</div>`;
  }
  function verMat() {
    const m = R.materiales(); if (!S.puntos.length) return '<div class="vacio"><b>Sin materiales</b><p>La lista se llena sola al dibujar la red.</p></div>';
    return `<div class="kp"><div><b>${num(m.metros)}</b>m de fibra</div><div><b>${num(m.reserva)}</b>m de reserva</div></div><h3>Fibra</h3><table class="tb"><tr><th>Tipo</th><th>Hilos</th><th>Metros</th></tr>${m.fibra.map(f => `<tr><td><i class="mu" style="background:${R.COLOR_FIBRA[f.tipo] || '#334155'}"></i>${esc(R.tipoFibra(f.tipo)?.nombre || f.tipo)}</td><td>${f.hilos}</td><td>${num(f.metros)}</td></tr>`).join('') || '<tr><td colspan="3">Sin tramos</td></tr>'}</table>` +
      `<h3>Elementos</h3><table class="tb">${Object.keys(T).map(k => [k, R.deTipo(k).length]).filter(x => x[1]).map(([k, n]) => `<tr><td>${T[k].plural}</td><td>${n}</td></tr>`).join('')}${m.divisores.map(([d, n]) => `<tr><td>Divisor ${d}</td><td>${n}</td></tr>`).join('')}</table><p class="nota">Los metros incluyen 10 % de holgura.</p><div class="acc">${boton('csv', 'Excel (CSV)', { i: 'bajar' })}${boton('kml', 'Google Earth (KML)', { i: 'bajar' })}</div>`;
  }
  function verPot() {
    const cl = R.deTipo('cliente'), o = op(); if (!cl.length) return '<div class="vacio"><b>Sin clientes</b><p>Agregue clientes en los puertos de una caja NAP para calcular la potencia que reciben.</p></div>';
    const r = cl.map(c => [c, R.potencia(c, o)]), n = k => r.filter(x => x[1].clase === k).length, orden = { mal: 0, medio: 1, nada: 2, bien: 3 };
    return `<div class="kp k4"><div class="bien"><b>${n('bien')}</b>Correctos</div><div class="medio"><b>${n('medio')}</b>Revisar</div><div class="mal"><b>${n('mal')}</b>Insuficientes</div><div><b>${n('nada')}</b>Sin ruta</div></div>` +
      r.sort((a, b) => orden[a[1].clase] - orden[b[1].clase] || (a[1].rx ?? 0) - (b[1].rx ?? 0)).map(([c, x]) => `<button type="button" class="el" data-a="ver" data-v="${c.id}"><em class="sg-p ${x.clase}"></em><span><b>${esc(c.codigo)}</b><small>${x.estado}${x.ok ? ` · margen ${x.margen.toFixed(1)} dB` : ''}</small></span><strong>${x.ok ? x.rx.toFixed(1) + ' dBm' : '–'}</strong></button>`).join('') +
      `<details class="gr aj"><summary>Ajustes del cálculo</summary><div class="fm">${lista('o-ont', 'Clase de ONT', [['', 'Según la OLT'], ...Object.entries(R.ONT).map(([k, v]) => [k, `${v.nombre} (${v.sens} dBm)`])], o.ont)}${campo('o-tx', 'Salida de la OLT (dBm)', o.tx, { t: 'number', paso: .1, min: -10, ph: 'Según modelo', mitad: 1 })}${campo('o-margen', 'Margen (dB)', o.margen, { t: 'number', paso: .5, mitad: 1 })}<h3>Pérdida medida por caja NAP (dB)</h3>${R.deTipo('nap').map(p => `<label class="cp m">${esc(p.codigo)}<input type="number" min="0" step="0.1" inputmode="decimal" data-nap="${p.id}" value="${o.nap[p.id] ?? ''}" placeholder="${R.DIV_DB[p.balanceador || '1x8']}"></label>`).join('')}</div></details><p class="nota">Estimación para diseño: 0.05 dB por empalme y 0.3 dB por conector. Confirme con un medidor de potencia.</p>`;
  }

  /* ----- Formularios de elementos ----- */
  function campos(tipo, p) {
    const x = p || modo?.datos || {}, base = campo('e-altura', 'Altura (m)', x.altura_m, { t: 'number', paso: .5, mitad: 1 }) + campo('e-capacidad', 'Capacidad', x.capacidad, { t: 'number', mitad: 1 }), notas = campo('e-notas', 'Notas', x.notas);
    const div = (v, vacio) => [...(vacio ? [['', 'Sin divisor (cable con hilos)']] : []), ...R.DIVISORES.map(d => [d, d])];
    if (tipo === 'nap') return lista('e-balanceador', 'Divisor de la caja', div(), x.balanceador || '1x8') + campo('e-entrada', 'Reserva de entrada (m)', x.metros_entrada, { t: 'number', mitad: 1 }) + campo('e-salida', 'Reserva de salida (m)', x.metros_salida, { t: 'number', mitad: 1 }) + base + notas;
    if (tipo === 'odf' || tipo === 'switch') return lista('e-splitter', 'Divisor interno', div(0, 1), x.splitter) + base + notas;
    if (tipo === 'olt') return lista('e-modelo', 'Modelo', CATALOGO_OLT.map(m => [m.id, m.nombre]), x.modelo) + base + notas;
    if (tipo === 'reserva') return lista('e-poste', 'Poste', [['', p ? 'Sin poste' : 'El que toque en el mapa'], ...R.deTipo('poste').map(q => [q.id, q.codigo])], x.poste_id) + campo('e-reserva', 'Metros de reserva', x.metros_reserva, { t: 'number' }) + notas;
    if (tipo === 'cliente') {
      const naps = R.deTipo('nap'), n = R.punto(x.nap_id) || (p ? null : naps.find(q => R.libres(q).length) || naps[0]);
      return lista('e-nap', 'Caja NAP', [...(naps.length && !p ? [] : [['', naps.length ? 'Sin asignar' : 'No hay cajas NAP']]), ...naps.map(q => [q.id, `${q.codigo} · ${R.libres(q).length} libres`])], n?.id) + lista('e-puerto', 'Puerto', opPuertos(n, p), x.puerto) + lista('e-acometida', 'Acometida', [[1, 'Monofibra (1 hilo)'], [2, 'Dúplex (2 hilos)']], x.hilos_acometida || 1, { mitad: 1 }) + lista('e-fibra', 'Fibra', opFibra(), x.fibra_acometida || fibraDefecto('G657A1'), { mitad: 1 }) + (p ? '' : marcar('e-auto', 'Trazar la acometida por los postes', x.auto !== false)) + notas;
    }
    return base + notas;
  }
  const opPuertos = (n, p) => n ? [...(p ? [] : [['', 'El primero libre']]), ...R.puertos(n, p?.id).map(q => [q.n, `Puerto ${q.n}${q.cliente ? ' · ' + q.cliente.codigo : ''}`, !!q.cliente])] : [['', '–']];
  function leer(tipo) {
    const d = { altura_m: N('e-altura') ?? null, capacidad: N('e-capacidad') === null ? null : Math.round(N('e-capacidad')), notas: V('e-notas') || null };
    if (tipo === 'nap') Object.assign(d, { balanceador: V('e-balanceador'), metros_entrada: N('e-entrada'), metros_salida: N('e-salida') });
    if (tipo === 'odf' || tipo === 'switch') d.splitter = V('e-splitter') || null;
    if (tipo === 'olt') d.modelo = V('e-modelo');
    if (tipo === 'reserva') Object.assign(d, { poste_id: V('e-poste') || null, metros_reserva: N('e-reserva') });
    if (tipo === 'cliente') Object.assign(d, { nap_id: V('e-nap') || null, puerto: N('e-puerto'), hilos_acometida: Number(V('e-acometida')), fibra_acometida: V('e-fibra') });
    return d;
  }

  /* ----- Herramientas ----- */
  const trazo = () => `${lista('r-max', 'Distancia máxima entre postes', [40, 60, 80, 120, 200].map(m => [m, m + ' m']), modo.max || 80)}${marcar('r-poste', 'Crear un poste en cada paso', modo.crearPoste)}`;
  const pie = (a, txt, no) => `<div class="fila-b">${boton('fin', 'Cancelar')}${boton(a, txt, { c: 'pri', d: no })}</div>`;
  const M = {
    poner: () => cab('Agregar elemento', modo.tipo ? 'Toque el mapa para colocarlo' : 'Elija qué va a colocar', 'fin') + `<div class="tipos">${Object.entries(T).map(([k, t]) => `<button type="button" data-a="tipo" data-v="${k}" aria-pressed="${modo.tipo === k}"><i style="--c:${t.color}">${ICO[k]}</i>${t.nombre}</button>`).join('')}</div>${modo.tipo ? `<div class="fm">${boton('aqui', 'Colocar en mi ubicación', { i: 'gps', c: 'ancho' })}${campos(modo.tipo)}</div>` : ''}`,
    mover: () => cab('Mover ' + esc(R.punto(modo.id)?.codigo), 'Arrastre el elemento a su nuevo lugar', 'fin') + `<p class="nota">Los tramos conectados se ajustan solos.</p><div class="acc">${boton('moverAqui', 'Usar mi ubicación', { i: 'gps' })}${boton('fin', 'Listo', { c: 'pri' })}</div>`,
    medir: () => cab('Medir distancia', 'Toque el mapa para agregar puntos', 'fin') + `<div class="kp"><div><b>${num(Math.round(R.recorrido(modo.pasos)))}</b>m en línea</div><div><b>${num(R.longitud(modo.pasos))}</b>m con holgura</div></div><div class="acc">${boton('quitar', 'Quitar último', { d: !modo.pasos.length })}${boton('limpiar', 'Empezar de nuevo', { d: !modo.pasos.length })}</div>`,
    ruta: () => cab('Recorrido', `${esc(modo.desde.codigo)} → ${esc(modo.hasta.codigo)}`, 'fin') + `<p class="nota">Toque los postes por donde pasa la fibra. Arrastre un número para moverlo o tóquelo para quitarlo.</p><div class="kp"><div><b>${modo.pasos.length}</b>pasos</div><div><b>${num(R.longitud([modo.desde, ...modo.pasos, modo.hasta]))}</b>m con holgura</div></div><div class="acc">${boton('auto', 'Trazar por postes', { i: 'troncal' })}${boton('quitar', 'Quitar último', { d: !modo.pasos.length })}</div><div class="fm">${trazo()}</div>${pie('guardarRuta', 'Guardar recorrido')}`,
    conectar: () => {
      const m = modo; if (!m.hasta) return cab('Conectar', m.desde ? `Desde ${esc(m.desde.codigo)}. Toque el destino` : 'Toque el elemento de origen', 'fin') + (m.desde ? `<p class="nota">Puede tocar postes o el mapa para marcar el recorrido antes del destino.</p><div class="acc">${boton('quitar', m.pasos.length ? 'Quitar último paso' : 'Cambiar origen')}</div><div class="fm">${marcar('r-poste', 'Crear un poste en cada paso', m.crearPoste)}</div>` : '<p class="nota">Sirve para unir una OLT con su ODF, o dos equipos entre sí. Para llevar fibra a varias cajas NAP use «Troncal».</p>');
      const olt = m.desde.tipo === 'olt' ? m.desde : null, div = m.nap && m.cable.splitter, sigue = m.padre && m.seguir, fib = sigue ? m.resto : null, h = m.hilos || (olt ? 2 : 12), us = m.nap ? R.usados(m.cable) : [];
      return cab('Datos del tramo', `${esc(m.desde.codigo)} → ${esc(m.hasta.codigo)}`, 'fin') + `<form id="f-conectar" class="fm">${olt ? lista('c-pon', 'Puerto PON de la OLT', Array.from({ length: R.modelo(olt)?.puertosPON || 1 }, (_, i) => { const o = S.tramos.find(t => t.desde_id === olt.id && t.puerto_pon === i + 1); return [i + 1, `PON ${i + 1}${o ? ' · en uso' : ''}`, !!o]; }), V('c-pon') || primerPon(olt)) : ''}${m.padre ? marcar('c-seguir', 'Continuar el cable con los hilos restantes', m.seguir) : ''}${lista('c-fibra', 'Tipo de fibra', opFibra(), V('c-fibra') || fibraDefecto('G652D'))}${div || (olt && m.hasta.splitter) ? `<p class="nota">${div ? `Salida del divisor ${esc(m.cable.splitter)}` : 'Entrada del divisor'}: 1 hilo.</p>` : lista('c-hilos', 'Hilos del cable', fib ? [[fib.length, fib.length + ' hilos restantes']] : opHilos(), h, { d: !!fib })}${m.nap && !div ? lista('c-hilo', 'Hilo que entra a la caja NAP', [['', 'El siguiente libre'], ...(fib || Array.from({ length: h }, (_, i) => i + 1)).map(k => [k, `${k} · ${R.hilo(k).nombre}${us.includes(k) ? ' (en uso)' : ''}`, us.includes(k)])], V('c-hilo')) : ''}${lista('c-estado', 'Estado', opEstado, V('c-estado') || 'planificado', { mitad: 1 })}${campo('c-metros', 'Longitud (m)', V('c-metros'), { t: 'number', mitad: 1, ph: num(R.longitud([m.desde, ...m.pasos, m.hasta])) })}${campo('c-notas', 'Notas', V('c-notas'))}<div class="ancho">${boton('auto', 'Trazar por postes', { i: 'troncal' })}</div>${trazo()}<p class="mal" id="e-mal" role="alert"></p><div class="fila-b">${boton('fin', 'Cancelar')}<button class="btn pri">Guardar tramo</button></div></form>`;
    },
    troncal: () => {
      const m = modo, d = m.origen?.splitter; return cab('Troncal', !m.origen ? 'Toque el ODF o switch de origen' : 'Toque las cajas NAP en orden', 'fin') + (m.origen ? `<ol class="tr"><li><b>${esc(m.origen.codigo)}</b>${d ? `Divisor ${d}: una fibra por caja` : 'Origen'}</li>${m.naps.map((n, i) => `<li><b>${esc(n.codigo)}</b>${num(R.longitud([d || !i ? m.origen : m.naps[i - 1], ...m.rutas[i], n]))} m · ${m.rutas[i].length} ${m.rutas[i].length === 1 ? 'paso' : 'pasos'}</li>`).join('')}</ol>${m.pasos.length ? `<p class="nota">${m.pasos.length} pasos marcados hacia la siguiente caja.</p>` : ''}<div class="acc">${boton('quitar', 'Quitar último')}</div>` : '<p class="nota">Lleva un cable a varias cajas NAP. En cada caja queda un hilo y los demás continúan.</p>') +
        `<div class="fm">${lista('r-fibra', 'Tipo de fibra', opFibra(), m.fibra || fibraDefecto('G652D'))}${d ? '' : lista('r-hilos', 'Hilos del cable', opHilos(), m.hilos || 12, { mitad: 1 }) + lista('r-caja', 'Hilos por caja', [1, 2, 3, 4].map(k => [k, k]), m.caja || 1, { mitad: 1 })}${marcar('r-auto', 'Seguir los postes automáticamente', m.auto !== false)}${trazo()}</div>${pie('guardarTroncal', 'Crear troncal', !m.naps.length)}`;
    }
  };
  const primerPon = o => { const u = S.tramos.filter(t => t.desde_id === o.id).map(t => t.puerto_pon); for (let i = 1; i <= (R.modelo(o)?.puertosPON || 1); i++) if (!u.includes(i)) return i; return ''; };
  /* Lo elegido en el panel se conserva al redibujarlo */
  function recordar() {
    if (!modo) return; const s = (k, id, f = V) => { if ($('#' + id)) modo[k] = f(id); };
    s('max', 'r-max', N); s('crearPoste', 'r-poste'); s('fibra', 'r-fibra'); s('hilos', 'r-hilos', N); s('caja', 'r-caja', N); s('auto', 'r-auto'); s('hilos', 'c-hilos', N); s('seguir', 'c-seguir');
    if (modo.k === 'poner' && modo.tipo && $('#e-notas')) modo.datos = { ...leer(modo.tipo), auto: V('e-auto') };
  }
  function iniciar(k, x = {}) { modo = k ? { k, pasos: [], ...x } : null; if (k) { sel = null; editar = false; abrirPanel(k === 'poner' && !x.tipo || k === 'troncal' ? true : innerWidth > 860); } map.getContainer().classList.toggle('mira', ['poner', 'medir', 'ruta', 'conectar', 'troncal'].includes(k)); refrescar(); }
  function abrirPanel(si) {
    /* En el teléfono el mapa se corre para que el panel no tape lo que se estaba viendo */
    if (map && innerWidth <= 860 && si !== panel.classList.contains('ab')) map.panBy([0, (si ? 1 : -1) * (panel.offsetHeight - 74) / 2], { animate: false });
    panel.classList.toggle('ab', si); $('#asa').setAttribute('aria-expanded', String(si)); }
  function elegir(t, id, centrar) {
    modo = null; map.getContainer().classList.remove('mira'); sel = id ? { t, id } : null; editar = false; refrescar(); cuerpo.scrollTop = 0; if (!sel) return; abrirPanel(true);
    const x = t === 'p' ? [R.punto(id)] : R.linea(R.tramo(id)); if (centrar && x[0]) x.length > 1 ? map.fitBounds(ll(x), { ...margen(), maxZoom: 19 }) : acercar(x[0]);
    else if (t === 'p' && innerWidth <= 860) { const q = map.latLngToContainerPoint([x[0].lat, x[0].lng]); if (q.y > map.getSize().y - panel.offsetHeight - 40 || q.y < 90) acercar(x[0], map.getZoom()); }
  }
  const margen = () => innerWidth > 860 ? { paddingTopLeft: [400, 80], paddingBottomRight: [80, 60] } : { paddingTopLeft: [30, 70], paddingBottomRight: [50, panel.classList.contains('ab') ? panel.offsetHeight + 24 : 100] };
  /* Centra en la parte del mapa que el panel no tapa */
  function acercar(p, z = Math.max(map.getZoom(), 18)) { const m = margen(), dx = (m.paddingTopLeft[0] - m.paddingBottomRight[0]) / 2, dy = (m.paddingBottomRight[1] - m.paddingTopLeft[1]) / 2; map.setView(map.unproject(map.project([p.lat, p.lng], z).add([-dx, dy]), z), z); }
  function ajustar(animar) { if (S.puntos.length) map.fitBounds(ll(S.puntos), { ...margen(), maxZoom: 19, animate: animar !== false }); }

  async function agregarPaso(g, p, ordenar) {
    recordar(); const m = modo; let x = p ? R.paso(p) : { lat: g.lat, lng: g.lng };
    if (p && m.pasos.some(q => q.poste_id === p.id)) return aviso(`${p.codigo} ya está en el recorrido`);
    if (!p && m.crearPoste) { const q = await guardar(() => insertar('puntos_fibra', { proyecto: S.proyecto, tipo: 'poste', codigo: R.codigoNuevo('poste'), lat: g.lat, lng: g.lng })); if (!q || modo !== m) return; S.puntos.push(q); x = R.paso(q); }
    ordenar ? m.pasos.splice(lugarEn([m.desde, ...m.pasos, m.hasta], x), 0, x) : m.pasos.push(x); refrescar();
  }
  const lugarEn = (l, q) => { let k = 0, c = Infinity; for (let i = 0; i < l.length - 1; i++) { const d = R.dist(l[i], q) + R.dist(q, l[i + 1]) - R.dist(l[i], l[i + 1]); if (d < c) { c = d; k = i; } } return k; };
  function clicMapa(g) {
    if (!P) return; if (!modo) return sel && elegir(); const k = modo.k; recordar();
    if (k === 'poner') return modo.tipo ? crear(g) : aviso('Elija primero el tipo de elemento');
    if (k === 'medir') { modo.pasos.push({ lat: g.lat, lng: g.lng }); return refrescar(); }
    if (k === 'ruta') return agregarPaso(g, null, true);
    if ((k === 'conectar' && modo.desde && !modo.hasta) || (k === 'troncal' && modo.origen)) return agregarPaso(g);
    if (k === 'conectar' && !modo.desde) aviso('Toque un elemento de origen'); if (k === 'troncal') aviso('Toque un ODF o switch de origen');
  }
  const esPaso = p => p.tipo === 'poste' || p.tipo === 'reserva';
  function clicPunto(p) {
    const k = modo?.k; recordar();
    if (k === 'poner') return modo.tipo ? crear(p, p) : aviso('Elija primero el tipo de elemento');
    if (k === 'medir') { modo.pasos.push({ lat: p.lat, lng: p.lng }); return refrescar(); }
    if (k === 'mover') return;
    if (k === 'ruta') return esPaso(p) ? agregarPaso(null, p, true) : aviso('Toque postes para marcar el recorrido');
    if (k === 'troncal') return tocarTroncal(p);
    if (k === 'conectar' && modo.desde && esPaso(p) && !modo.hasta) return agregarPaso(null, p);
    const juntos = S.puntos.filter(q => (k !== 'conectar' || !esPaso(q)) && R.dist(p, q) < 3);
    if (juntos.length > 1) {
      const d = document.createElement('div'); d.innerHTML = '<b>¿Cuál quiere abrir?</b>' + juntos.map(q => `<button type="button" data-q="${q.id}"><i style="--c:${T[q.tipo].color}">${ICO[q.tipo]}</i>${esc(q.codigo)}</button>`).join('');
      d.onclick = e => { const b = e.target.closest('[data-q]'); if (b) { map.closePopup(); usar(R.punto(b.dataset.q)); } }; return L.popup({ className: 'juntos', maxWidth: 240 }).setLatLng([p.lat, p.lng]).setContent(d).openOn(map);
    }
    usar(p);
  }
  function usar(p) {
    if (modo?.k !== 'conectar') return elegir('p', p.id);
    const m = modo; if (m.hasta) return; if (!m.desde) { if (esPaso(p)) return aviso('Un poste es parte del recorrido, no el origen'); m.desde = p; return refrescar(); }
    if (m.desde.id === p.id) return aviso('Elija un destino distinto');
    const cl = [m.desde, p].find(x => x.tipo === 'cliente'), nap = [m.desde, p].find(x => x.tipo === 'nap');
    if (cl && nap) { if (cl.nap_id !== nap.id) return aviso(`Asigne primero ${cl.codigo} a ${nap.codigo} desde «Editar»`, { mal: true }); return trazarAcometida(cl, m.desde === nap ? m.pasos : m.pasos.reverse()); }
    m.hasta = p; if (p.tipo === 'olt') { [m.desde, m.hasta] = [p, m.desde]; m.pasos.reverse(); }
    m.nap = m.hasta.tipo === 'nap' ? m.hasta : m.desde.tipo === 'nap' ? m.desde : null; m.cable = m.nap === m.hasta ? m.desde : m.hasta;
    if (m.desde.tipo === 'nap' && m.hasta.tipo === 'nap') { const e = R.entradaDe(m.desde); if (e && R.consumidos(e).length) { m.resto = R.fibrasDe(e).filter(f => !R.consumidos(e).includes(f)); if (m.resto.length) { m.padre = e; m.seguir = true; } } }
    abrirPanel(true); refrescar();
  }
  function tocarTroncal(p) {
    const m = modo;
    if (!m.origen) { if (p.tipo !== 'odf' && p.tipo !== 'switch') return aviso('El origen debe ser un ODF o un switch'); m.origen = p; return refrescar(); }
    if (esPaso(p)) return agregarPaso(null, p);
    if (p.tipo !== 'nap') return aviso('Toque una caja NAP'); if (m.naps.some(n => n.id === p.id)) return aviso(`${p.codigo} ya está en el troncal`);
    if (R.entradaDe(p)) return aviso(`${p.codigo} ya tiene fibra de entrada`, { mal: true });
    let r = m.pasos; if (!r.length && m.auto !== false) { r = R.porPostes(m.origen.splitter ? m.origen : m.naps.at(-1) || m.origen, p, m.max || 80); if (!r) { aviso('No hay postes que unan ese tramo: se dibuja en línea recta'); r = []; } }
    m.naps.push(p); m.rutas.push(r); m.pasos = []; refrescar();
  }

  /* ----- Cambios ----- */
  let creando = false;
  async function crear(g, sobre) {
    if (creando) return; const m = modo, tipo = m.tipo, d = leer(tipo), auto = V('e-auto');
    if (tipo === 'reserva') { const q = R.punto(d.poste_id) || (sobre?.tipo === 'poste' ? sobre : null); if (q) { d.poste_id = q.id; g = q; } }
    if (tipo === 'cliente') { const n = R.punto(d.nap_id); if (!n) return aviso('Agregue primero una caja NAP para el cliente', { mal: true }); const l = R.libres(n); if (!l.length) return aviso(`${n.codigo} no tiene puertos libres`, { mal: true }); d.puerto = d.puerto || l[0]; if (!l.includes(d.puerto)) return aviso('Ese puerto ya está ocupado', { mal: true }); }
    creando = true; const p = await guardar(() => insertar('puntos_fibra', { proyecto: S.proyecto, tipo, codigo: R.codigoNuevo(tipo), lat: g.lat, lng: g.lng, ...d })); creando = false; if (!p) return;
    S.puntos.push(p); R.indexar(); if (m.datos) m.datos.puerto = null;
    if (tipo === 'cliente' && auto) { const n = R.punto(p.nap_id); await guardarAcometida(p, n, R.porPostes(n, p, 80) || []); }
    if (modo === m) refrescar(); else dibujar();
    aviso(`${p.codigo} agregado`, { accion: 'Deshacer', fn: () => quitarPunto(p) });
  }
  async function quitarPunto(p) {
    const ok = await guardar(async () => { await pedir(sb.from('puntos_fibra').delete().eq('id', p.id)); await leerRed(S.proyecto); return true; });
    if (ok) { if (sel?.id === p.id) sel = null; if (modo && modo.k !== 'poner') modo = null; refrescar(); } return ok;
  }
  /* Al mover un elemento también se mueven sus reservas y los recorridos que pasan por él.
     Una longitud escrita a mano no se recalcula. */
  async function mover(p, g) {
    const antes = { lat: p.lat, lng: p.lng }, toca = S.tramos.filter(t => R.linea(t) && (t.desde_id === p.id || t.hasta_id === p.id || pasa(t, p))).map(t => ({ t, auto: Math.abs((t.longitud_m || 0) - R.longitud(R.linea(t))) <= 2 }));
    const ok = await guardar(async () => {
      await cambiar('puntos_fibra', p, { lat: g.lat, lng: g.lng });
      for (const r of S.puntos.filter(x => x.tipo === 'reserva' && x.poste_id === p.id)) await cambiar('puntos_fibra', r, { lat: g.lat, lng: g.lng });
      for (const { t, auto } of toca) { const c = {}; if (pasa(t, p)) c.ruta = t.ruta.map(q => q.poste_id === p.id ? { ...q, lat: g.lat, lng: g.lng } : q); if (auto) c.longitud_m = R.longitud(R.linea({ ...t, ...c })); if (Object.keys(c).length) await cambiar('tramos_fibra', t, c); }
      return true;
    });
    refrescar(); if (ok) aviso(`${p.codigo} movido`, { accion: 'Deshacer', fn: () => mover(p, antes) });
  }
  async function guardarAcometida(c, n, ruta) {
    const t = acometida(c, n), d = { proyecto: S.proyecto, desde_id: n.id, hasta_id: c.id, tipo_fibra: c.fibra_acometida || fibraDefecto('G657A1'), hilos: c.hilos_acometida || 1, fibras: null, hilo_nap: null, hilos_nap: null, ruta, longitud_m: R.longitud([n, ...ruta, c]), estado: t?.estado || 'planificado', continua_de: null };
    return guardar(async () => { if (t) await cambiar('tramos_fibra', t, d); else S.tramos.push(await insertar('tramos_fibra', d)); return true; });
  }
  function trazarAcometida(c, inicial) {
    const n = R.punto(c.nap_id), t = acometida(c, n); let r = inicial?.length ? inicial : t ? (t.desde_id === n.id ? t.ruta || [] : [...(t.ruta || [])].reverse()) : R.porPostes(n, c, 80) || [];
    iniciar('ruta', { cliente: c, desde: n, hasta: c, pasos: r.map(x => ({ ...x })) });
  }
  const falla = t => { const e = $('#e-mal'); if (e) e.textContent = t; };
  async function guardarPunto() {
    const p = R.punto(sel.id), d = leer(p.tipo); d.codigo = V('e-codigo'); if (!d.codigo) return falla('Escriba el código.');
    if (S.puntos.some(q => q.id !== p.id && q.codigo === d.codigo)) return falla('Ese código ya existe en este desplaze.');
    if (p.tipo === 'reserva') { delete d.altura_m; delete d.capacidad; const q = R.punto(d.poste_id); if (q) Object.assign(d, { lat: q.lat, lng: q.lng }); }
    if (p.tipo === 'cliente') { delete d.altura_m; delete d.capacidad; const n = R.punto(d.nap_id); if (n && !d.puerto) return falla('Elija un puerto libre.'); if (n && R.clientesDe(n).some(c => c.id !== p.id && c.puerto === d.puerto)) return falla('Ese puerto ya está ocupado.'); if (!n) d.puerto = null; }
    if (p.tipo === 'nap') { const max = Math.max(0, ...R.clientesDe(p).map(c => c.puerto || 0)); if (max > R.salidas(d.balanceador)) return falla(`Hay un cliente en el puerto ${max}. Muévalo antes de usar un divisor ${d.balanceador}.`); }
    const vieja = p.tipo === 'cliente' && p.nap_id ? acometida(p, R.punto(p.nap_id) || {}) : null, otraNap = vieja && d.nap_id !== p.nap_id;
    if (!await guardar(async () => { await cambiar('puntos_fibra', p, d); if (otraNap) { await pedir(sb.from('tramos_fibra').delete().eq('id', vieja.id)); S.tramos = S.tramos.filter(t => t !== vieja); } else if (vieja) await cambiar('tramos_fibra', vieja, { hilos: d.hilos_acometida, tipo_fibra: d.fibra_acometida }); return true; })) return;
    if (otraNap && p.nap_id) await guardarAcometida(p, R.punto(p.nap_id), R.porPostes(R.punto(p.nap_id), p, 80) || []);
    editar = false; refrescar(); aviso('Cambios guardados');
  }
  async function guardarTramo() {
    const t = R.tramo(sel.id), usa = R.consumidos(t), d = { tipo_fibra: V('t-fibra'), longitud_m: Math.round(N('t-metros') ?? R.longitud(R.linea(t))), notas: V('t-notas') || null };
    if (!t.fibras) d.hilos = N('t-hilos'); const h = N('t-hilo'); if (h) { d.hilo_nap = h; if (t.hilos_nap) d.hilos_nap = [h]; }
    if (!t.fibras && Math.max(0, h || 0, ...(h ? [] : usa)) > d.hilos) return falla('El hilo que entra a la caja NAP no existe en un cable de ' + d.hilos + ' hilos.');
    if (!t.fibras && d.hilos !== t.hilos && S.tramos.some(x => x.continua_de === t.id)) return falla('Este cable continúa hacia otra caja. Para cambiar los hilos, cree el troncal de nuevo.');
    if (await guardar(() => cambiar('tramos_fibra', t, d))) { editar = false; refrescar(); aviso('Cambios guardados'); }
  }
  async function guardarConexion() {
    const m = modo, olt = m.desde.tipo === 'olt', div = m.nap && m.cable.splitter, fib = m.padre && V('c-seguir') ? m.resto : null, total = div || (olt && m.hasta.splitter) ? 1 : fib ? fib.length : N('c-hilos'); let h = null;
    if (div && R.ramasDe(m.cable) >= R.salidas(m.cable.splitter)) return falla(`${m.cable.codigo} ya usa todas las salidas de su divisor.`);
    if (olt && !N('c-pon')) return falla('La OLT no tiene puertos PON libres.');
    if (m.nap && !div) { const us = R.usados(m.cable); h = N('c-hilo') || (fib || Array.from({ length: total }, (_, i) => i + 1)).find(k => !us.includes(k)); if (!h || us.includes(h) || h > Math.max(total, ...(fib || []))) return falla('No hay un hilo libre en ese cable. Elija otro hilo o un cable con más hilos.'); }
    const d = { proyecto: S.proyecto, desde_id: m.desde.id, hasta_id: m.hasta.id, tipo_fibra: V('c-fibra'), hilos: total, longitud_m: Math.round(N('c-metros') ?? R.longitud([m.desde, ...m.pasos, m.hasta])), estado: V('c-estado'), notas: V('c-notas') || null, hilo_nap: h, ruta: m.pasos, fibras: fib, continua_de: fib ? m.padre.id : null }; if (olt) d.puerto_pon = N('c-pon');
    const b = $('#f-conectar .pri'); b.disabled = true; const t = await guardar(() => insertar('tramos_fibra', d)); if (!t) { b.disabled = false; return; } S.tramos.push(t); elegir('t', t.id); aviso('Tramo guardado');
  }
  async function guardarTroncal(_, b) {
    recordar(); const m = modo, d = m.origen.splitter, caja = m.caja || 1, total = m.hilos || 12;
    if (d && R.ramasDe(m.origen) + m.naps.length > R.salidas(d)) return aviso(`El divisor ${d} de ${m.origen.codigo} no tiene tantas salidas libres`, { mal: true });
    let fib = Array.from({ length: total }, (_, i) => i + 1); /* cada troncal es un cable nuevo */
    if (!d && fib.length < caja * m.naps.length) return aviso(`Faltan hilos: el cable tiene ${total} y se necesitan ${caja * m.naps.length}`, { mal: true });
    b.disabled = true; let ant = m.origen, padre = null, n = 0;
    await guardar(async () => { for (const [i, nap] of m.naps.entries()) { const usa = d ? null : fib.slice(0, caja), t = await insertar('tramos_fibra', { proyecto: S.proyecto, desde_id: ant.id, hasta_id: nap.id, tipo_fibra: m.fibra || V('r-fibra'), hilos: d ? 1 : fib.length, fibras: d ? null : fib, hilo_nap: d ? null : usa[0], hilos_nap: usa, longitud_m: R.longitud([ant, ...m.rutas[i], nap]), estado: 'planificado', ruta: m.rutas[i], continua_de: padre }); S.tramos.push(t); n++; if (!d) { fib = fib.slice(caja); ant = nap; padre = t.id; } } });
    if (n < m.naps.length) { m.naps.splice(0, n); m.rutas.splice(0, n); iniciar(); return aviso(`Se crearon ${n} tramos y luego falló. Revise y complete el resto.`, { mal: true }); }
    iniciar(); aviso(`Troncal creado: ${n} ${n === 1 ? 'tramo' : 'tramos'}`);
  }
  async function borrar() {
    const s = sel; if (s.t === 't') { const t = R.tramo(s.id); if (!await confirmar('Eliminar tramo', `Se quitará ${nombreTramo(t)}. No se puede deshacer.`)) return; if (await guardar(async () => { await pedir(sb.from('tramos_fibra').delete().eq('id', t.id)); await leerRed(S.proyecto); return true; })) { elegir(); aviso('Tramo eliminado'); } return; }
    const p = R.punto(s.id), n = R.tramosDe(p.id).length, c = p.tipo === 'nap' ? R.clientesDe(p).length : 0;
    if (!await confirmar(`Eliminar ${p.codigo}`, `${n ? `También se ${n === 1 ? 'eliminará 1 tramo conectado' : `eliminarán ${n} tramos conectados`}. ` : ''}${c ? `${c} ${c === 1 ? 'cliente quedará' : 'clientes quedarán'} sin caja. ` : ''}No se puede deshacer.`)) return;
    if (await quitarPunto(p)) aviso(`${p.codigo} eliminado`);
  }
  const ubicacion = () => new Promise(ok => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, m: Math.round(p.coords.accuracy) }), () => { aviso('Permita el acceso a la ubicación en su navegador', { mal: true }); ok(null); }, { enableHighAccuracy: true, timeout: 15000 }) : ok(null));
  const bajar = (nombre, tipo, txt) => { const u = URL.createObjectURL(new Blob([txt], { type: tipo })), a = document.createElement('a'); a.href = u; a.download = nombre.replace(/[^\w.-]+/g, '_'); a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };

  const A = {
    cerrar: () => elegir(), fin: () => iniciar(), noEditar() { editar = false; pintar(); }, editar() { editar = true; pintar(); cuerpo.scrollTop = 0; }, borrar,
    tab(v) { tab = v; refrescar(); cuerpo.scrollTop = 0; abrirPanel(true); }, modo(v) { if (!P) return; if (modo?.k === v) return iniciar(); iniciar(v, v === 'troncal' ? { naps: [], rutas: [] } : {}); },
    ver: id => elegir('p', id, true), verTramo: id => elegir('t', id, true),
    tipo(v) { modo.tipo = v; modo.datos = null; pintar(); if (innerWidth <= 860) abrirPanel(false); aviso(`Toque el mapa para colocar: ${T[v].nombre}`); },
    clienteEn(v) { const [nap_id, n] = v.split('|'); iniciar('poner', { tipo: 'cliente', datos: { nap_id, puerto: Number(n) } }); if (innerWidth <= 860) abrirPanel(false); aviso(`Toque el mapa para ubicar el cliente del puerto ${n}`); },
    conectarDe: id => { iniciar('conectar', { desde: R.punto(id) }); }, mover: id => { iniciar('mover', { id }); acercar(R.punto(id)); }, ruta(id) { const t = R.tramo(id), a = R.punto(t.desde_id), b = R.punto(t.hasta_id); iniciar('ruta', { tramo: t, desde: a, hasta: b, pasos: (t.ruta || []).map(x => ({ ...x })) }); }, acometida: id => trazarAcometida(R.punto(id)),
    quitar() { const m = modo; recordar(); if (m.pasos.length) m.pasos.pop(); else if (m.k === 'troncal') { if (m.naps.length) { m.naps.pop(); m.rutas.pop(); } else m.origen = null; } else if (m.k === 'conectar') m.desde = null; refrescar(); }, limpiar() { modo.pasos = []; refrescar(); },
    auto() { recordar(); const r = R.porPostes(modo.desde, modo.hasta, modo.max || 80); if (!r) return aviso('No hay postes que unan ambos puntos. Aumente la distancia o márquelos en el mapa.', { mal: true }); modo.pasos = r; refrescar(); aviso(`Recorrido por ${r.length} ${r.length === 1 ? 'poste' : 'postes'}`); },
    async guardarRuta(_, b) { const m = modo; b.disabled = true; let ok; if (m.cliente) ok = await guardarAcometida(m.cliente, m.desde, m.pasos); else ok = await guardar(() => cambiar('tramos_fibra', m.tramo, { ruta: m.pasos, longitud_m: R.longitud([m.desde, ...m.pasos, m.hasta]) })); if (!ok) { b.disabled = false; return; } m.cliente ? elegir('p', m.cliente.id) : elegir('t', m.tramo.id); aviso('Recorrido guardado'); }, guardarTroncal,
    async estado(v) { const x = sel.t === 'p' ? R.punto(sel.id) : R.tramo(sel.id); if (await guardar(() => cambiar(sel.t === 'p' ? 'puntos_fibra' : 'tramos_fibra', x, { estado: v }))) refrescar(); },
    async copiar(v) { try { await navigator.clipboard.writeText(v); aviso('Coordenadas copiadas'); } catch (e) { aviso(v); } },
    async aqui() { recordar(); const g = await ubicacion(); if (g && modo?.k === 'poner') { acercar(g, 19); await crear(g); if (g.m > 15) aviso(`Colocado con precisión de ${g.m} m. Revise la posición.`); } }, async moverAqui() { const p = R.punto(modo.id), g = await ubicacion(); if (g) { acercar(g, 19); mover(p, g); } },
    async gps(_, b) { b.disabled = true; const g = await ubicacion(); b.disabled = false; if (!g) return; cYo.clearLayers(); L.circle([g.lat, g.lng], { radius: g.m, color: '#2257A6', weight: 1, fillOpacity: .12, interactive: false }).addTo(cYo); L.marker([g.lat, g.lng], { interactive: false, icon: L.divIcon({ className: 'yo-aqui', iconSize: [18, 18] }) }).addTo(cYo); acercar(g, 18); },
    ajustar, masZoom: () => map.zoomIn(), menosZoom: () => map.zoomOut(), panel: () => abrirPanel(!panel.classList.contains('ab')),
    capas(_, b) { const c = $('#capas'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', String(!c.hidden)); pintarCapas(); }, fondo(v) { MAPA.fondo(v); pintarCapas(); },
    color(v) { capas.color = v; guardarCapas(); }, csv() { const f = [['Desplaze', S.proyecto, P.nombre], [], ['Origen', 'Destino', 'Tipo de fibra', 'Hilos', 'Longitud (m)', 'Estado', 'Notas'], ...S.tramos.map(t => [R.punto(t.desde_id)?.codigo, R.punto(t.hasta_id)?.codigo, t.tipo_fibra, t.hilos, t.longitud_m, R.ESTADOS[t.estado] || t.estado, t.notas]), [], ['Elemento', 'Código', 'Detalle', 'Estado', 'Latitud', 'Longitud', 'Notas'], ...S.puntos.map(p => [T[p.tipo].nombre, p.codigo, p.tipo === 'nap' ? 'Divisor ' + (p.balanceador || '1x8') : detalleCorto(p), R.ESTADOS[p.estado || 'planificado'], p.lat, p.lng, p.notas])];
      /* Un texto que empieza como fórmula no debe ejecutarse al abrirlo en Excel */
      bajar(`materiales-${S.proyecto}.csv`, 'text/csv;charset=utf-8', '\ufeff' + f.map(r => r.map(v => `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" : '') + String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')); },
    kml() { const c = h => 'ff' + h.slice(5, 7) + h.slice(3, 5) + h.slice(1, 3), g = l => l.map(p => `${p.lng},${p.lat}`).join(' ');
      bajar(`red-${S.proyecto}.kml`, 'application/vnd.google-earth.kml+xml', `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${esc(P.nombre)}</name>${Object.entries(T).map(([k, t]) => `<Style id="${k}"><IconStyle><color>${c(t.color)}</color></IconStyle></Style>`).join('')}${Object.entries(T).map(([k, t]) => { const l = R.deTipo(k); return l.length ? `<Folder><name>${t.plural}</name>${l.map(p => `<Placemark><name>${esc(p.codigo)}</name><description>${esc(detalleCorto(p))}</description><styleUrl>#${k}</styleUrl><Point><coordinates>${g([p])}</coordinates></Point></Placemark>`).join('')}</Folder>` : ''; }).join('')}<Folder><name>Fibra</name>${S.tramos.filter(t => R.linea(t)).map(t => `<Placemark><name>${esc(nombreTramo(t))}</name><description>${t.hilos} hilos, ${t.longitud_m} m</description><Style><LineStyle><color>${c(R.COLOR_FIBRA[t.tipo_fibra] || '#334155')}</color><width>4</width></LineStyle></Style><LineString><tessellate>1</tessellate><coordinates>${g(R.linea(t))}</coordinates></LineString></Placemark>`).join('')}</Folder></Document></kml>`); }
  };
  const guardarCapas = () => { try { localStorage.setItem('fibra-capas', JSON.stringify(capas)); } catch (e) {} pintarCapas(); refrescar(); };
  function pintarCapas() {
    const ley = capas.color === 'estado' ? [['Planificado', '#64748B'], ['En obra', '#F59E0B'], ['Instalado', '#16A34A']] : [...new Set(S.tramos.map(t => t.tipo_fibra))].map(k => [R.tipoFibra(k)?.nombre || k, R.COLOR_FIBRA[k] || '#334155']);
    $('#capas').innerHTML = `<h3>Mapa${MAPA.esGoogle ? ' de Google' : ''}</h3><div class="fondos">${Object.entries(MAPA.FONDOS).map(([k, t]) => `<button type="button" data-a="fondo" data-v="${k}" aria-pressed="${MAPA.actual === k}">${t}</button>`).join('')}</div><h3>Color de la fibra</h3><div class="fondos">${[['fibra', 'Por tipo'], ['estado', 'Por estado']].map(([k, t]) => `<button type="button" data-a="color" data-v="${k}" aria-pressed="${capas.color === k}">${t}</button>`).join('')}</div>${ley.map(([t, c]) => `<p class="ley"><i style="background:${c}"></i>${esc(t)}</p>`).join('')}<label class="ck"><input type="checkbox" data-capa="codigos"${capas.codigos ? ' checked' : ''}><span>Mostrar códigos</span></label><label class="ck"><input type="checkbox" data-capa="postes"${capas.postes ? ' checked' : ''}><span>Mostrar postes</span></label>`;
    map.getContainer().classList.toggle('sin-cod', !capas.codigos);
  }

  /* ----- Búsqueda ----- */
  let resultados = [];
  function buscar() {
    const q = $('#buscar').value.trim(), r = $('#res'), n = q.toLowerCase(), g = q.match(/^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/); if (!q) { r.hidden = true; return; }
    resultados = g ? [{ nombre: 'Ir a estas coordenadas', sub: q, lat: +g[1], lng: +g[2] }] : S.puntos.filter(p => p.codigo.toLowerCase().includes(n) || (p.notas || '').toLowerCase().includes(n)).slice(0, 7).map(p => ({ p, nombre: p.codigo, sub: detalleCorto(p) }));
    if (!g && q.length > 2) resultados.push({ dir: q, nombre: `Buscar la dirección «${q}»`, sub: MAPA.esGoogle ? 'Google Maps' : 'OpenStreetMap' }); pintarRes();
  }
  const pintarRes = () => { const r = $('#res'); r.hidden = false; r.innerHTML = resultados.map((x, i) => `<button type="button" data-i="${i}">${x.p ? `<i style="--c:${T[x.p.tipo].color}">${ICO[x.p.tipo]}</i>` : `<i style="--c:#5A687D">${ICO[x.dir ? 'buscar' : 'ir']}</i>`}<span><b>${esc(x.nombre)}</b><small>${esc(x.sub || '')}</small></span></button>`).join('') || '<p class="nota">Sin resultados</p>'; };
  async function ir(x) {
    if (!x) return; if (x.dir) { $('#res').innerHTML = '<p class="nota">Buscando…</p>'; try { resultados = (await MAPA.direccion(x.dir)).map(d => ({ ...d, nombre: d.nombre.split(',')[0], sub: d.nombre })); pintarRes(); } catch (e) { $('#res').innerHTML = '<p class="nota">No se pudo buscar la dirección. Intente de nuevo.</p>'; } return; }
    $('#res').hidden = true; $('#buscar').blur(); if (x.p) { $('#buscar').value = ''; return modo && modo.k !== 'mover' ? acercar(x.p) : elegir('p', x.p.id, true); }
    cYo.clearLayers(); L.marker([x.lat, x.lng], { title: x.nombre, icon: L.divIcon({ className: 'marca-b', iconSize: [18, 18] }) }).addTo(cYo).on('click', () => cYo.clearLayers()); acercar(x, 18);
  }
  $('#buscar').addEventListener('input', buscar); $('#buscar').addEventListener('focus', buscar);
  $('#buscar').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ir(resultados[0]); } if (e.key === 'Escape') { e.stopPropagation(); $('#res').hidden = true; } });
  $('#res').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) ir(resultados[b.dataset.i]); });

  /* ----- Eventos ----- */
  document.addEventListener('click', e => { if (!e.target.closest('.busca')) $('#res').hidden = true; if (!e.target.closest('#capas,[data-a=capas]') && e.target.isConnected && !$('#capas').hidden) { $('#capas').hidden = true; $('[data-a=capas]').setAttribute('aria-expanded', 'false'); } const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset.v, b); });
  document.addEventListener('submit', e => { const f = { 'f-punto': guardarPunto, 'f-tramo': guardarTramo, 'f-conectar': guardarConexion }[e.target.id]; if (f) { e.preventDefault(); f(); } });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || $('dialog[open]')) return; if (!$('#capas').hidden) { $('#capas').hidden = true; return; } if (modo) iniciar(); else if (editar) A.noEditar(); else if (sel) elegir(); });
  panel.addEventListener('change', async e => {
    const x = e.target; recordar();
    if (x.id === 'e-nap') { const n = R.punto(x.value), p = editar ? R.punto(sel.id) : null; $('#e-puerto').innerHTML = opPuertos(n, p).map(([k, t, no]) => `<option value="${k}"${no ? ' disabled' : ''}>${esc(t)}</option>`).join(''); }
    if (x.id === 'c-hilos' || x.id === 'c-seguir') pintar();
    if (x.dataset.pasa) { const t = R.tramo(x.dataset.pasa), p = R.punto(sel.id), ruta = (t.ruta || []).filter(q => q.poste_id !== p.id); if (x.checked) ruta.splice(R.lugar({ ...t, ruta }, p), 0, R.paso(p)); x.disabled = true; await guardar(() => cambiar('tramos_fibra', t, { ruta, longitud_m: R.longitud(R.linea({ ...t, ruta })) })); dibujar(); pintar(); $('details.gr', cuerpo)?.setAttribute('open', ''); }
    if (/^o-/.test(x.id) || x.dataset.nap) { const o = op(); if (x.dataset.nap) { if (x.value === '') delete o.nap[x.dataset.nap]; else o.nap[x.dataset.nap] = Math.max(0, Number(x.value)); } else { o.ont = V('o-ont'); o.margen = N('o-margen') ?? 3; o.tx = N('o-tx') ?? undefined; } guardarOp(o); refrescar(); $('.aj').open = true; }
  });
  $('#capas').addEventListener('change', e => { const k = e.target.dataset.capa; if (k) { capas[k] = e.target.checked; guardarCapas(); } });
  $('#proy').addEventListener('change', e => abrir(e.target.value));
  addEventListener('beforeunload', e => { if (enCurso) e.preventDefault(); });

  async function abrir(codigo) {
    P = proyectos.find(p => p.codigo === codigo) || proyectos[0]; $('#proy').value = P.codigo; document.title = `${P.nombre} · Desplaze Fibra Óptica`; history.replaceState(null, '', '?proyecto=' + encodeURIComponent(P.codigo)); modo = sel = null; editar = false; estado('Cargando…');
    try { await leerRed(P.codigo); estado(''); } catch (e) { R.cargar({ proyecto: P.codigo, puntos: [], tramos: [] }); P = null; estado('Sin cargar', true); cuerpo.innerHTML = `<div class="vacio"><b>No se pudo abrir</b><p>${esc(error(e))}</p><button type="button" class="btn pri" data-a="otra">Intentar de nuevo</button></div>`; A.otra = () => abrir(codigo); dibujar(); return; }
    map.getContainer().classList.remove('mira'); refrescar(); pintarCapas(); ajustar(false);
  }

  /* ----- Arranque ----- */
  await SESION.exigir(); $('#cuenta').innerHTML = barraCuenta(); SESION.cargarPerfil();
  map = MAPA.crear('mapa', () => { if (!$('#capas').hidden) pintarCapas(); }); [cLineas, cPuntos, cGuia, cYo].forEach(c => c.addTo(map));
  const nivel = () => { const z = map.getZoom(); map.getContainer().dataset.z = z < 15 ? 'lejos' : z < 17 ? 'medio' : 'cerca'; }; map.on('zoomend', nivel); nivel(); map.on('click', e => clicMapa(e.latlng));
  abrirPanel(innerWidth > 860);
  try {
    const [tipos, ps] = await Promise.all([pedir(sb.from('fibra_tipos').select('*').order('codigo')), todas(() => sb.from('proyectos').select('*').order('updated_at', { ascending: false }).order('id'))]); S.tipos = tipos; proyectos = ps;
    if (!ps.length) { location.replace('./'); return; } const q = new URLSearchParams(location.search); if (q.get('ver') === 'potencia') { tab = 'pot'; abrirPanel(true); }
    $('#proy').innerHTML = ps.map(p => `<option value="${esc(p.codigo)}">${esc(p.nombre)} · ${esc(p.codigo)}</option>`).join(''); await abrir(q.get('proyecto'));
  } catch (e) { cuerpo.innerHTML = `<div class="vacio"><b>No se pudo cargar</b><p>${esc(error(e))}</p><a class="btn pri" href="">Intentar de nuevo</a></div>`; }
})();

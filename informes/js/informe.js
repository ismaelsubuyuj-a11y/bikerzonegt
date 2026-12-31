/* Convierte los datos en el documento final. No modifica nada. */
window.INFORME = (function () {
  const esc = MAPA.esc, def = id => DATOS.SECCIONES.find(s => s.id === id);
  const num = v => { const s = String(v ?? '').trim().replace(',', '.'); return s && isFinite(s) ? +s : null; };
  const dinero = v => { const s = String(v ?? '').replace(/^\s*Q/i, '').replace(/[,\s]/g, ''); return s && isFinite(s) ? +s : null; };
  const fmt = v => v === null ? '' : v.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const filas = (r, id) => (r[id] || []).filter(f => def(id).cols.some(c => !c.op && !c.calc && String(f[c.k] ?? '').trim()) || (f._k && r.fotos.some(x => x.ref === id + '.' + f._k)));

  /* ---- Fotos enlazadas: foto.ref = «sección.clave de la fila» ---- */
  const etiqueta = (id, f) => DATOS.FOTO[id].map(k => String(f[k] ?? '').trim()).filter(Boolean).join(', ') || `${def(id).fila[0].toUpperCase() + def(id).fila.slice(1)} sin nombre`;
  /* «3 puntos, 1 identificado y 2 sin identificar» */
  function reparto(x) {
    const t = num(x.tot), i = num(x.ide) || 0; if (!(t > 0)) return '';
    return `${t} ${t === 1 ? 'punto' : 'puntos'}, ${i} ${i === 1 ? 'identificado' : 'identificados'}${t > i ? ` y ${t - i} sin identificar` : ''}`;
  }
  /* En las áreas, cada foto de antes va junto a su foto de después. null: espacio vacío. */
  function enPares(l) {
    const de = k => l.filter(f => f.fase === k), a = de('Antes'), d = de('Después'), o = l.filter(f => !a.includes(f) && !d.includes(f)), p = [];
    if (!a.length || !d.length) return [...a, ...d, ...o];
    for (let i = 0; i < Math.max(a.length, d.length); i++) p.push(a[i] || null, d[i] || null);
    return p.concat(o);
  }
  /* ---- Presupuestos ---- */
  const esPre = r => r.tipo === 'presupuesto';
  /* Nombre de cada apartado según el documento. */
  const TIT_PRE = { alcance: 'Descripción del trabajo', fotos: 'Fotografías', firmas: 'Aceptación' };
  const titulo = (r, s, corto) => esPre(r) && TIT_PRE[s.id] || corto && s.corto || s.t;
  const palabras = r => esPre(r) ? { doc: 'presupuesto', Doc: 'Presupuesto', firmar: 'Aceptar y firmar', firma: 'Firma de aceptación', firmo: 'aceptó y firmó', de: 'para aceptarlo', ok: 'Acepto este presupuesto y sus condiciones', ya: 'aceptado y firmado' }
    : { doc: 'informe', Doc: 'Informe', firmar: 'Firmar de recibido', firma: 'Firma de recibido', firmo: 'firmó de recibido', de: 'de recibido', ok: 'Recibo este informe de conformidad', ya: 'firmado de recibido' };
  /* Descuento: un monto (500) o un porcentaje (10 %). mal: no se entiende o pasa del subtotal. */
  function sumas(r) {
    const c = x => Math.round(x * 100 + 1e-6) / 100, S = def('pres'), sub = c(total(r, S)), t = String(r.descuento || '').trim(), p = /^(.+?)\s*%$/.exec(t), v = t ? dinero(p ? p[1] : t.replace(/^q\.?\s*/i, '')) : 0;
    const mal = v === null || v < 0 || (p ? v > 100 : v > sub), des = mal ? 0 : c(p ? sub * v / 100 : v), neto = c(sub - des), suma = r.impuesto === DATOS.IMPUESTO[1], iva = suma ? c(neto * .12) : 0;
    return { sub, des, por: p && !mal ? p[1].trim() + ' %' : '', suma, iva, total: c(neto + iva), mal, faltan: sinDato(r, S) };
  }
  const filasSuma = r => { const x = sumas(r); return [...(x.des || x.suma ? [['Subtotal', x.sub]] : []), ...(x.des ? [['Descuento' + (x.por ? ` (${x.por})` : ''), -x.des]] : []), ...(x.suma ? [['IVA (12 %)', x.iva]] : []), ['Total' + (x.faltan ? ' parcial' : ''), x.total]]; };
  const quetzal = v => (v < 0 ? '− ' : '') + 'Q ' + fmt(Math.abs(v)).replace(/^$/, '0.00');
  const cuadro = r => `<dl class="sumas">${filasSuma(r).map(([t, v], i, l) => `<div${i === l.length - 1 ? ' class="gran"' : ''}><dt>${t}</dt><dd>${quetzal(v)}</dd></div>`).join('')}</dl>`;
  function detalle(r) {
    const f = filas(r, 'pres'), S = def('pres'), tot = S.cols.find(c => c.calc).calc, foto = x => x._k && r.fotos.find(q => q.ref === 'pres.' + x._k), hay = f.some(foto), x = sumas(r);
    return `<table class="pre${hay ? ' conf' : ''}"><thead><tr>${hay ? '<th>Foto</th>' : ''}<th>Descripción</th><th class="n">Cantidad</th><th class="n">Precio unitario</th><th class="n">Total</th></tr></thead><tbody>${f.map(y => { const i = foto(y), p = dinero(y.pre), t = tot(y); return `<tr>${hay ? `<td>${i ? `<img src="${esc(i.src)}" alt="${esc(y.desc)}">` : ''}</td>` : ''}<td class="q-d"><b>${esc(y.desc.trim() || 'Sin nombre')}</b>${y.det.trim() ? texto(y.det) : ''}</td><td class="n" data-l="Cantidad">${esc(y.cant.trim() || '—')}<small>${esc(y.uni)}</small></td><td class="n" data-l="Precio">${p === null ? 'Por definir' : quetzal(p)}</td><td class="n" data-l="Total">${t === null ? 'Por definir' : quetzal(t)}</td></tr>`; }).join('')}</tbody></table>${cuadro(r)}<p class="pie-nota">Montos en quetzales.${r.impuesto === DATOS.IMPUESTO[0] ? ' Los precios incluyen IVA.' : ''}${x.faltan ? ' El total no incluye los renglones por definir.' : ''}</p>`;
  }
  /* Todas las fotos en el orden en que se imprimen, agrupadas por sección. */
  function galeria(r) {
    const por = new Map(), g = [], ya = new Set(), O = DATOS.FASES;
    r.fotos.forEach(f => { if (f.ref) por.set(f.ref, [...(por.get(f.ref) || []), f]); });
    let n = 0;
    /* Las áreas imprimen sus fotos en su propio apartado, así que se numeran primero. */
    DATOS.SECCIONES.filter(s => DATOS.FOTO[s.id]).sort((a, b) => !!b.areas - !!a.areas).forEach(s => {
      const l = [];
      (r[s.id] || []).forEach(x => { if (x._k) (q => s.areas ? enPares(q).filter(Boolean) : q.slice().sort((a, b) => O.indexOf(a.fase) - O.indexOf(b.fase)))(por.get(s.id + '.' + x._k) || []).forEach((f, i) => { if (!ya.has(f)) { ya.add(f); const mini = s.mini && !i && r.sec.includes(s.id); l.push({ f, n: mini ? '' : ++n, et: etiqueta(s.id, x), ...(mini && { mini }) }); } }); });
      if (l.length) g.push({ id: s.id, t: s.t, l });
    });
    const l = r.fotos.filter(f => !ya.has(f)).map(f => ({ f, n: ++n, et: '' }));
    if (l.length) g.push({ id: '', t: g.length ? 'Otras fotografías' : '', l });
    return g;
  }
  const enArea = (r, g) => !!g.id && !!def(g.id).areas && r.sec.includes(g.id);
  /* La primera foto de cada renglón del presupuesto ya sale junto a su precio. */
  const registro = r => galeria(r).filter(g => !enArea(r, g)).map(g => ({ ...g, l: g.l.filter(x => !x.mini) })).filter(g => g.l.length);
  const figura = ({ f, n, et }) => `<figure><img src="${esc(f.src)}" alt=""><figcaption><b>Foto ${n}${f.fase !== 'General' ? ' · ' + esc(f.fase) : ''}</b> ${esc([et, f.pie.trim()].filter(Boolean).join('. '))}</figcaption></figure>`;
  /* Dibujo de cada patch panel con la etiqueta de sus puertos. */
  function paneles(r) {
    const P = new Map();
    filas(r, 'patch').forEach(x => { const p = num(x.pto), n = x.panel.trim(); if (!Number.isInteger(p) || p < 1 || p > 96) return; const k = n.toLowerCase(); if (!P.has(k)) P.set(k, [n, new Map()]); P.get(k)[1].set(p, x); });
    return [...P.values()].map(([n, m]) => {
      const max = Math.max(...m.keys()), t = max <= 12 ? 12 : Math.ceil(max / 24) * 24, ok = [...m.values()].filter(x => x.estado === 'Etiquetado').length;
      return `<div class="pp"><p><b>${esc(n || 'Patch panel')}</b><span>${ok} de ${m.size} ${m.size === 1 ? 'puerto etiquetado' : 'puertos etiquetados'}</span></p><div role="img" aria-label="Dibujo del panel ${esc(n)}">${Array.from({ length: t }, (_, i) => { const x = m.get(i + 1); return `<i class="${x ? x.estado === 'Etiquetado' ? 'ok' : x.estado === 'Identificado' ? 'pen' : 'sin' : ''}"><small>${i + 1}</small>${esc(x ? x.id.trim() : '') || '&nbsp;'}</i>`; }).join('')}</div></div>`;
    }).join('');
  }
  const total = (r, s) => filas(r, s.id).reduce((a, f) => a + (s.cols.find(c => c.k === s.total[0]).calc(f) || 0), 0);
  const sinDato = (r, s) => filas(r, s.id).filter(f => s.cols.find(c => c.calc).calc(f) === null).length;
  const rotulo = (r, s) => s.total[1] + (sinDato(r, s) ? ` parcial, ${sinDato(r, s)} por definir` : '');
  const conTotal = (s, v) => s.total[2] === 'Q' ? 'Q ' + fmt(v) : fmt(v) + ' ' + s.total[2];
  const fecha = f => { if (!f) return ''; const d = new Date(f + 'T12:00:00'); return isNaN(d) ? f : d.toLocaleDateString('es-GT', { day: 'numeric', month: 'long', year: 'numeric' }); };

  /* Oculta valores secretos habituales en configuraciones de equipos. */
  const CLAVE = /((?:\b|[-_])(?:password|passwd|secret|passphrase|community|contraseña|clave|(?:wpa2?|wpa3)-psk|psk|(?:private|pre-?shared|auth|encryption|authentication)-key|key(?=\s*[=:]|\s+\d\s))(?:\s*[=:]\s*|\s+)(?:(?:ascii|hex|sha256|sha512|\d)\s+)*)(?!(?:add|set|print|remove|export)\b)("[^"]*"|'[^']*'|\S+)/gi;
  const ocultar = t => String(t || '').replace(CLAVE, '$1••••••');
  const tieneClaves = t => ocultar(t) !== String(t || '');

  const texto = t => {
    let h = '', ul = false;
    String(t || '').split(/\n/).forEach(l => {
      const m = l.match(/^\s*[-•*]\s+(.*)/);
      if (m) { if (!ul) { h += '<ul>'; ul = true; } h += '<li>' + esc(m[1]) + '</li>'; return; }
      if (ul) { h += '</ul>'; ul = false; }
      if (l.trim()) h += '<p>' + esc(l) + '</p>';
    });
    return h + (ul ? '</ul>' : '');
  };
  const CLASE = { Pasa: 'ok', Completada: 'ok', Completado: 'ok', Etiquetado: 'ok', Identificado: 'med', Cumple: 'ok', Falla: 'mal', 'No cumple': 'mal', 'Crítico': 'mal', Alto: 'alto', Medio: 'med', 'En proceso': 'med', Pendiente: 'pen', Bajo: 'pen' };
  const chip = v => `<span class="chip ${CLASE[v] || 'pen'}">${esc(v)}</span>`;

  function contar(r, id) {
    const f = filas(r, id), c = { total: f.length, Pasa: 0, Falla: 0, Pendiente: 0 };
    f.forEach(x => c[x.res || 'Pendiente']++);
    return c;
  }
  const PROBADAS = DATOS.SECCIONES.filter(s => s.prueba).map(s => [s.id, s.prueba]);
  const mapasUtiles = r => r.mapas.filter(m => m.nodos.length || m.fondo);
  const cifrasDe = r => PROBADAS.filter(p => r.sec.includes(p[0])).map(([id, t]) => [t, contar(r, id)]).filter(x => x[1].total);
  const tablaCifras = r => { const c = cifrasDe(r); return c.length ? `<h3>Resultados de las pruebas</h3><table class="res"><thead><tr><th>Concepto</th><th class="n">Total</th><th class="n">Pasan</th><th class="n">Fallan</th><th class="n">Sin resultado</th></tr></thead><tbody>${c.map(([t, n]) => `<tr><td>${t}</td><td class="n">${n.total}</td><td class="n">${n.Pasa}</td><td class="n">${n.Falla}</td><td class="n">${n.Pendiente}</td></tr>`).join('')}</tbody></table>` : ''; };

  function vacia(r, s) {
    if (s.tipo === 'texto') return s.id !== 'resumen' && !String(r[s.id] || '').trim();
    if (s.tipo === 'tabla') return !filas(r, s.id).length;
    if (s.tipo === 'mapas') return !mapasUtiles(r).length;
    if (s.tipo === 'configs') return !r.configs.some(c => c.texto.trim());
    if (s.tipo === 'hallazgos') return !r.hallazgos.some(h => h.t.trim() || h.d.trim());
    if (s.tipo === 'fotos') return !registro(r).length;
    if (s.tipo === 'oferta') return !DATOS.OFERTA.some(([k]) => r[k].trim());
    return s.tipo === 'firmas' ? false : !r[s.id].length;
  }

  const CUERPO = {
    texto: (r, s) => texto(s.id === 'resumen' && !r.resumen.trim() ? redactar(r) : r[s.id]) + (s.id === 'resumen' ? tablaCifras(r) : ''),
    mapas: (r, s, em, tit) => mapasUtiles(r).map((m, i) => `<div class="mapa${m.ancha ? ' ancha' : ''}">${i ? '' : tit}<h3>${esc(m.t || (m.auto ? 'Mapa general de la red' : 'Mapa ' + (i + 1)))}</h3>${m.nota.trim() ? `<p>${esc(m.nota)}</p>` : ''}${MAPA.svg(m)}${MAPA.leyenda(m)}</div>`).join(''),
    normas: r => '<ul>' + r.normas.map(n => `<li>${esc(n)}</li>`).join('') + '</ul>',
    oferta: r => `<dl class="cond">${DATOS.OFERTA.filter(([k]) => r[k].trim()).map(([k, l]) => `<div><dt>${l}</dt><dd>${texto(r[k])}</dd></div>`).join('')}</dl>`,
    tabla(r, s) {
      if (s.id === 'pres') return detalle(r);
      const f = filas(r, s.id);
      if (s.areas) {
        const G = galeria(r).find(g => g.id === s.id)?.l || [];
        return f.map(x => {
          const l = G.filter(q => q.f.ref === s.id + '.' + x._k), F = enPares(l.map(q => q.f)).map(q => q ? figura({ ...l.find(y => y.f === q), et: '' }) : '<span></span>').join('');
          if (s.id === 'sinid') { const c = x.cab.trim(), q = reparto(x); return `<div class="area"><h3>${esc(x.area.trim() || (c ? 'Cable ' + c : 'Punto sin identificar'))}</h3><p><b>${esc(x.mot)}.</b>${c || q ? ' ' + esc([c && 'Cable ' + c, q].filter(Boolean).join(': ')) + '.' : ''}</p>${x.obs.trim() ? texto(x.obs) : ''}${F ? `<div class="fotos">${F}</div>` : ''}</div>`; }
          return `<div class="area"><h3>${esc(x.area.trim() || 'Área')} ${chip(x.estado || 'Pendiente')}</h3><p><b>${esc(x.trab)}.</b> ${esc(x.obs)}</p>${F ? `<div class="fotos">${F}</div>` : ''}</div>`;
        }).join('');
      }
      /* Las columnas sin ningún dato no se imprimen. */
      const nf = new Map();
      if (DATOS.FOTO[s.id] && r.sec.includes('fotos')) galeria(r).find(g => g.id === s.id)?.l.forEach(({ f, n }) => nf.set(f.ref, [...(nf.get(f.ref) || []), n]));
      const val = (x, c) => c.foto ? (nf.get(s.id + '.' + x._k) || []).join(', ') : c.calc ? fmt(c.calc(x)) : s.id === 'inversion' && c.k === 'pre' && dinero(x.pre) !== null ? fmt(dinero(x.pre)) : c.k === 'fecha' ? String(x.fecha || '').split('-').reverse().join('/') : x[c.k];
      const cols = [...s.cols, ...(nf.size ? [{ k: '_f', l: 'Foto', w: 8, foto: true }] : [])].filter(c => f.some(x => String(val(x, c) ?? '').trim()));
      const w = cols.reduce((a, c) => a + c.w, 0);
      let h = '';
      if (PROBADAS.some(p => p[0] === s.id)) {
        const c = contar(r, s.id);
        h = `<p class="cuenta"><b>${c.total}</b> en total · <b>${c.Pasa}</b> pasan · <b>${c.Falla}</b> fallan · <b>${c.Pendiente}</b> sin resultado</p>`;
      }
      return h + `<table><colgroup>${cols.map(c => `<col style="width:${(c.w / w * 100).toFixed(2)}%">`).join('')}</colgroup><thead><tr>${cols.map(c => `<th${c.num ? ' class="n"' : ''}>${esc(c.l)}</th>`).join('')}</tr></thead><tbody>` +
        f.map(x => '<tr>' + cols.map(c => `<td${c.num ? ' class="n"' : ''}>${c.k === 'res' || c.k === 'estado' ? chip(x[c.k] || 'Pendiente') : esc(val(x, c))}</td>`).join('') + '</tr>').join('') + '</tbody></table>' + (s.total ? `<p class="total"><span>${rotulo(r, s)}${s.id === 'inversion' && r.iva !== DATOS.IVA[0] ? ` (${esc(r.iva)})` : ''}</span><b>${conTotal(s, total(r, s))}</b></p>` : '') + (s.id === 'patch' ? paneles(r) : '');
    },
    configs: r => r.configs.filter(c => c.texto.trim()).map(c => `<div class="cfg"><h3>${esc(c.t || 'Configuración')}</h3>${c.nota ? `<p>${esc(c.nota)}</p>` : ''}<pre>${esc(r.ocultarClaves ? ocultar(c.texto) : c.texto)}</pre></div>`).join('') + (r.ocultarClaves && r.configs.some(c => tieneClaves(c.texto)) ? '<p class="pie-nota">Las credenciales se omiten en este documento por seguridad.</p>' : ''),
    hallazgos: r => r.hallazgos.filter(h => h.t.trim() || h.d.trim()).sort((a, b) => DATOS.SEV.indexOf(a.sev) - DATOS.SEV.indexOf(b.sev)).map(h => `<div class="hall"><h3>${chip(h.sev)} ${esc(h.t)}</h3>${texto(h.d)}${h.rec.trim() ? `<div class="rec"><b>Acción recomendada</b>${texto(h.rec)}</div>` : ''}</div>`).join(''),
    fotos: r => registro(r).map(g => `${g.t && !esPre(r) ? `<h3>${esc(g.t)}</h3>` : ''}<div class="fotos${r.fotos.length > 12 ? ' tres' : ''}">${g.l.map(figura).join('')}</div>`).join(''),
    firmas: (r, s, em) => `<p>${esPre(r) ? `La firma del cliente confirma que acepta este presupuesto y sus condiciones${r.fechaEntrega ? ', el ' + fecha(r.fechaEntrega) : ''}.` : `Las partes dejan constancia de la entrega de este informe${r.fechaEntrega ? ' el ' + fecha(r.fechaEntrega) : ''}.`}</p>${r.obsEntrega.trim() ? `<h3>Observaciones${esPre(r) ? '' : ' de la entrega'}</h3>` + texto(r.obsEntrega) : ''}<div class="firmas">` +
      [['tecnico', esPre(r) ? 'Presenta' : 'Entrega', em.nombre], ['cliente', esPre(r) ? 'Acepta' : 'Recibe conforme', r.cliente.empresa], ['visto', 'Visto bueno', r.cliente.empresa]].filter(([k]) => k !== 'visto' || r.firmas.visto.nombre.trim() || r.firmas.visto.img).map(([k, rol, emp]) => { const f = r.firmas[k]; return `<div><div class="trazo">${f.img ? `<img src="${esc(f.img)}" alt="Firma">` : ''}</div><b>${esc(f.nombre || (k === 'tecnico' ? r.tecnico : k === 'cliente' ? r.cliente.contacto : '') || ' ')}</b><span>${esc(f.cargo || (k === 'cliente' ? r.cliente.cargo : ''))}</span><span>${rol}${emp ? ' · ' + esc(emp) : ''}</span>${f.img && f.linea ? `<span>${esc(f.linea)}</span>` : ''}</div>`; }).join('') + '</div>'
  };

  function htmlPre(r, em) {
    const secs = /* Las fotos adicionales van al final, como anexo. */ ['alcance', 'pres'].map(def).concat(DATOS.SECCIONES.filter(s => !['alcance', 'pres', 'oferta', 'firmas', 'fotos'].includes(s.id)), ['oferta', 'firmas', 'fotos'].map(def)).filter(s => !s.fija && r.sec.includes(s.id) && !vacia(r, s));
    const c = r.cliente, li = l => l.filter(x => x[1] && String(x[1]).trim()).map(([k, v]) => `<span>${k ? `<i>${k}</i> ` : ''}${esc(v)}</span>`).join('');
    return `<article class="informe presu">
<section class="ficha">
  <div class="q-cab"><img src="${window.LOGO || ''}" alt="${esc(em.nombre)}"><div><strong>Presupuesto</strong><b>${esc(r.numero)}</b><span>${esc(fecha(r.fecha))}</span>${r.version && r.version !== '1.0' ? `<span>Versión ${esc(r.version)}</span>` : ''}${r.estado === 'Final' ? '' : '<span class="borr">Borrador</span>'}</div></div>
  <div class="q-dat"><div><small>Dirigido a</small><b>${esc(c.empresa || c.contacto || '—')}</b>${li([['', c.dep], ['Atención:', c.empresa && [c.contacto, c.cargo].filter(Boolean).join(', ')], ['Teléfono:', c.tel], ['Correo:', c.email], ['NIT:', c.nit], ['Dirección:', c.dir]])}</div>
  <div><small>Presentado por</small><b>${esc(em.nombre)}</b>${li([['Elaborado por:', r.tecnico], ['Teléfono:', em.tel], ['Correo:', em.email], ['', em.web], ['NIT:', em.nit], ['Dirección:', em.dir]])}</div></div>
  ${r.proyecto.trim() ? `<h1>${esc(r.proyecto)}</h1>` : ''}${[['Lugar', r.sitio], ['NOG', r.nog], ['Orden', r.orden]].filter(x => x[1].trim()).length ? `<p class="q-lug">${[['Lugar', r.sitio], ['NOG', r.nog], ['Orden', r.orden]].filter(x => x[1].trim()).map(x => `${x[0]}: ${esc(x[1])}`).join(' · ')}</p>` : ''}
</section>
${secs.map(s => `<section class="sec s-${s.tipo}" id="i-${s.id}">${(t => (s.tipo === 'mapas' ? '' : t) + CUERPO[s.tipo](r, s, em, t))(`<h2>${titulo(r, s)}</h2>`)}</section>`).join('')}
</article>`;
  }
  function html(r, em) {
    if (esPre(r)) return htmlPre(r, em);
    const secs = DATOS.SECCIONES.filter(s => !s.fija && r.sec.includes(s.id) && !vacia(r, s));
    const c = r.cliente, dl = l => `<dl>${l.filter(x => x[1]).map(x => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>`;
    const periodo = [fecha(r.inicio), fecha(r.fin)].filter(Boolean).join(' al ');
    return `<article class="informe">
<section class="portada">
  <div class="p-cab"><img src="${window.LOGO || ''}" alt="${esc(em.nombre)}"><div><b>${esc(r.numero)}</b><span>Versión ${esc(r.version || '1.0')}</span>${r.estado === 'Final' ? '' : '<span class="borr">Borrador</span>'}</div></div>
  <div class="p-tit"><span>${esc(DATOS.PLANTILLAS[r.tipo]?.t || 'Informe técnico')}</span><h1>${esc(r.titulo || 'Informe técnico')}</h1><p>${esc(r.proyecto)}</p></div>
  <div class="p-dat"><div><small>Presentado a</small><b>${esc(c.empresa || '—')}</b>${[c.dep, [c.contacto, c.cargo].filter(Boolean).join(', ')].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div><div><small>Presentado por</small><b>${esc(em.nombre)}</b>${[em.nit && 'NIT ' + em.nit, em.dir, em.tel, em.email, em.web].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
  <div class="p-pie"><span>${esc(fecha(r.fecha))}</span><span>${esc(r.clasif)}</span></div>
</section>
<section class="ficha">
  <h2>Información del documento</h2>
  <h3>Datos del trabajo</h3>
  ${dl([['Cliente o institución', c.empresa], ['Unidad o dependencia', c.dep], ['Atención', [c.contacto, c.cargo].filter(Boolean).join(', ')], ['Teléfono', c.tel], ['Correo', c.email], ['Lugar del trabajo', r.sitio || c.dir], ['Período de ejecución', periodo], ['Contrato u orden', r.orden], ['NOG (Guatecompras)', r.nog]])}
  <h3>Control del documento</h3>
  ${dl([['Número', r.numero], ['Versión y estado', (r.version || '1.0') + ' · ' + r.estado], ['Fecha de emisión', fecha(r.fecha)], ['Clasificación', r.clasif], ['Elaborado por', r.tecnico], ['Revisado por', r.reviso], ['Aprobado por', r.aprobo]])}
  ${secs.some(s => s.id === 'resumen') ? '' : tablaCifras(r)}
  ${secs.length ? `<h3>Contenido</h3><ol class="indice">${secs.map(s => `<li><a href="#i-${s.id}">${s.t}</a></li>`).join('')}</ol>` : ''}
</section>
${secs.map((s, i) => `<section class="sec s-${s.tipo}" id="i-${s.id}">${(t => (s.tipo === 'mapas' ? '' : t) + CUERPO[s.tipo](r, s, em, t))(`<h2><i>${i + 1}.</i>${s.t}</h2>`)}</section>`).join('')}
</article>`;
  }

  /* Encabezado y numeración de página del PDF. */
  function cssPagina(r, em) {
    const q = s => '"' + String(s || '').replace(/[\\"<>\n\r]/g, ' ') + '"';
    const f = 'font:500 8pt Inter,Arial,sans-serif;color:#55606F;';
    if (esPre(r)) return `@page{size:letter;margin:20mm 17mm 18mm;@top-left{content:${q(r.cliente.empresa || r.cliente.contacto)};${f}}@top-right{content:${q('Presupuesto ' + r.numero + (r.estado === 'Final' ? '' : ' · BORRADOR'))};${f}}@bottom-left{content:${q([em.nombre, em.tel, em.email].filter(Boolean).join(' · '))};${f}}@bottom-right{content:"Página " counter(page) " de " counter(pages);${f}}}@page :first{margin-top:15mm;@top-left{content:none}@top-right{content:none}}@page mapa{size:letter landscape}`;
    return `@page{size:letter;margin:20mm 17mm 18mm;@top-left{content:${q(em.nombre)};${f}}@top-right{content:${q(r.numero + (r.estado === 'Final' ? '' : ' · BORRADOR'))};${f}}@bottom-left{content:${q([r.cliente.empresa, r.clasif].filter(Boolean).join(' · '))};${f}}@bottom-right{content:"Página " counter(page) " de " counter(pages);${f}}}@page :first{margin:0;@top-left{content:none}@top-right{content:none}@bottom-left{content:none}@bottom-right{content:none}}@page mapa{size:letter landscape}`;
  }

  /* Lista de pendientes antes de entregar. */
  function revisar(r) {
    const a = [], on = id => r.sec.includes(id);
    if (esPre(r)) {
      if (!r.cliente.empresa.trim() && !r.cliente.contacto.trim()) a.push(['general', 'Falta a quién va dirigido.']);
      if (!r.cliente.tel.trim()) a.push(['general', 'Falta el teléfono del cliente.']);
      if (!r.tecnico.trim()) a.push(['general', 'Falta quién elaboró el presupuesto.']);
      if (on('pres')) { const f = filas(r, 'pres'), k = f.filter(x => !r.fotos.some(q => x._k && q.ref === 'pres.' + x._k)).length; if (!f.length) a.push(['pres', 'Agrega al menos un producto o servicio.']); if (k) a.push(['pres', `${k} renglón(es) sin foto.`]); if (sumas(r).mal) a.push(['pres', 'El descuento no es válido y no se está aplicando.']); }
      if (on('oferta')) DATOS.OFERTA.slice(0, 3).forEach(([k, l]) => { if (!r[k].trim()) a.push(['oferta', `Falta: ${l.toLowerCase()}.`]); });
    } else {
      if (!r.cliente.empresa.trim()) a.push(['general', 'Falta el nombre del cliente.']);
      if (!r.tecnico.trim()) a.push(['general', 'Falta el técnico responsable.']);
    }
    if (r.inicio && r.fin && r.fin < r.inicio) a.push(['general', 'La fecha final es anterior a la de inicio.']);
    PROBADAS.filter(p => on(p[0])).forEach(([id, t]) => {
      const c = contar(r, id);
      if (c.Pendiente) a.push([id, `${t}: ${c.Pendiente} sin resultado.`]);
      if (c.Falla) a.push([id, `${t}: ${c.Falla} con falla. Explica la corrección en Hallazgos o Recomendaciones.`]);
      const v = {}; filas(r, id).forEach(x => { const k = (x.id || '').trim().toUpperCase(); if (k) v[k] = (v[k] || 0) + 1; });
      const d = Object.keys(v).filter(k => v[k] > 1);
      if (d.length) a.push([id, `${t}: identificadores repetidos (${d.slice(0, 5).join(', ')}).`]);
    });
    if (on('puntos')) { const l = filas(r, 'puntos').filter(x => num(x.long) > 90).map(x => x.id || '?'); if (l.length) a.push(['puntos', `Más de 90 m: ${l.slice(0, 8).join(', ')}. Confirma la medida.`]); }
    if (on('fibra')) { const l = filas(r, 'fibra').filter(x => num(x.perd) !== null && num(x.lim) !== null && x.res === 'Pasa' && num(x.perd) > num(x.lim)).map(x => x.id || '?'); if (l.length) a.push(['fibra', `Marcados como «Pasa» con pérdida mayor al límite: ${l.join(', ')}.`]); }
    if (on('configs') && !r.ocultarClaves && r.configs.some(c => tieneClaves(c.texto))) a.push(['configs', 'Las configuraciones muestran contraseñas.']);
    if (on('tableros')) { const l = filas(r, 'tableros').filter(x => num(x.med) !== null && num(x.prot) && num(x.med) > .8 * num(x.prot)).map(x => [x.tab, x.cir].filter(Boolean).join(' ') || '?'); if (l.length) a.push(['tableros', `Corriente mayor al 80 % de la protección: ${l.slice(0, 6).join(', ')}. Verifica si es carga continua.`]); }
    if (on('seguridad')) { const f = filas(r, 'seguridad'), p = f.filter(x => x.estado === 'Pendiente').length, x = f.filter(x => x.estado === 'No cumple').length; if (p) a.push(['seguridad', `Seguridad eléctrica: ${p} aspecto(s) sin verificar.`]); if (x) a.push(['seguridad', `Seguridad eléctrica: ${x} aspecto(s) no cumplen.`]); }
    DATOS.SECCIONES.filter(s => s.total && on(s.id)).forEach(s => { const c = s.cols.find(c => c.calc), k = filas(r, s.id).filter(f => c.calc(f) === null).length; if (k) a.push([s.id, `«${s.t}»: ${k} fila(s) sin datos numéricos completos; no suman al total.`]); });
    if (on('mapas')) mapasUtiles(r).forEach((m, i) => {
      const t = m.t || 'Mapa ' + (i + 1), g = m.enlaces.filter(e => e.sug).length, u = m.fondo || m.nodos.length < 2 ? 0 : m.nodos.filter(n => !m.enlaces.some(e => e.a === n.id || e.b === n.id)).length;
      if (g) a.push(['mapas', `«${t}»: ${g} conexión(es) sugeridas sin confirmar.`]);
      if (u) a.push(['mapas', `«${t}»: ${u} equipo(s) sin conexión.`]);
    });
    if (on('rack')) { const f = filas(r, 'rack'), p = f.filter(x => x.estado !== 'Completado').length, k = f.filter(x => !r.fotos.some(q => q.ref === 'rack.' + x._k && q.fase === 'Después')).length; if (p) a.push(['rack', `Ordenamiento: ${p} área(s) sin completar.`]); if (k) a.push(['rack', `Ordenamiento: ${k} área(s) sin foto de después.`]); }
    /* Los cables con explicación en «Puntos sin identificar» ya no se avisan. */
    const casos = on('sinid') ? filas(r, 'sinid') : [], dicho = new Set(casos.filter(x => x.obs.trim()).map(x => x.cab.trim().toLowerCase()).filter(Boolean));
    if (casos.length) {
      const e = casos.filter(x => !x.obs.trim()).length, k = casos.filter(x => !r.fotos.some(q => x._k && q.ref === 'sinid.' + x._k)).length, m = casos.filter(x => num(x.ide) > num(x.tot) && num(x.tot) !== null).length;
      if (e) a.push(['sinid', `Puntos sin identificar: ${e} caso(s) sin explicación.`]); if (k) a.push(['sinid', `Puntos sin identificar: ${k} caso(s) sin foto.`]); if (m) a.push(['sinid', `Puntos sin identificar: ${m} caso(s) con más puntos identificados que puntos en total.`]);
    }
    if (on('patch')) {
      const f = filas(r, 'patch'), si = f.filter(x => (x.estado === 'Por identificar' || !x.ubi.trim()) && !dicho.has(x.id.trim().toLowerCase())).length, p = f.filter(x => x.estado !== 'Etiquetado').length - f.filter(x => x.estado === 'Por identificar').length, rep = g => { const v = {}; f.forEach(x => { const k = g(x); if (k) (v[k.toUpperCase()] = v[k.toUpperCase()] || [k, 0])[1]++; }); return Object.values(v).filter(x => x[1] > 1).map(x => x[0]); };
      const e = rep(x => x.id.trim()), q = rep(x => x.pto.trim() && [x.panel.trim(), x.pto.trim()].filter(Boolean).join(' puerto '));
      if (si) a.push(['patch', `Cables: ${si} sin identificar a dónde van.`]); if (p) a.push(['patch', `Cables: ${p} identificados sin etiquetar.`]); if (e.length) a.push(['patch', `Cables: etiquetas repetidas (${e.slice(0, 5).join(', ')}).`]); if (q.length) a.push(['patch', `Patch panel: puertos repetidos (${q.slice(0, 5).join(', ')}).`]);
    }
    if (on('equipos')) {
      const v = {}, eq = filas(r, 'equipos'), suyo = new Set(eq.map(x => x.n.trim().toLowerCase())), ca = on('patch') ? filas(r, 'patch').filter(x => !x.ubi.trim() || !suyo.has(x.ubi.trim().toLowerCase())).map(x => { const [con, ...p] = x.con.split('/'); return { con, pto: p.join('/'), n: x.id.trim() || x.ubi.trim(), tipo: 'cable' }; }) : []; eq.concat(ca, eq.filter(x => x.n.trim() && x.ptoe.trim()).map(x => ({ con: x.n, pto: x.ptoe, n: 'entrada desde ' + (x.con.trim() || 'otro equipo') }))).forEach(x => { const c = x.con.trim(), p = x.pto.trim(); if (c && p) { const k = `${c}, puerto ${p}`; (v[k.toLowerCase()] = v[k.toLowerCase()] || [k, []])[1].push(x.n || x.tipo || '?'); } });
      const d = Object.values(v).filter(x => x[1].length > 1); if (d.length) a.push(['equipos', `Mismo puerto usado más de una vez: ${d.slice(0, 3).map(x => `${x[0]} (${x[1].join(', ')})`).join('; ')}.`]);
    }
    { /* Misma IP en dos equipos distintos. */
      const v = new Map(); [['equipos', 'n'], ['camaras', 'id'], ['patch', 'ubi']].forEach(([id, k]) => { if (on(id)) filas(r, id).forEach((x, i) => { const ip = x.ip.trim(), n = x[k].trim() || (id === 'patch' && x.id.trim()) || `fila ${i + 1}`; if (ip) v.set(ip, (v.get(ip) || new Map()).set(n.toLowerCase(), n)); }); });
      const d = [...v].filter(x => x[1].size > 1); if (d.length) a.push([on('equipos') ? 'equipos' : on('patch') ? 'patch' : 'camaras', `IP repetida: ${d.slice(0, 3).map(([ip, n]) => `${ip} (${[...n.values()].join(', ')})`).join('; ')}.`]);
    }
    if (on('fotos')) { const n = galeria(r).filter(g => !g.id).flatMap(g => g.l).filter(x => !x.f.pie.trim()).length; if (n) a.push(['fotos', `${n} foto(s) sin descripción.`]); }
    const v = DATOS.SECCIONES.filter(s => !s.fija && on(s.id) && vacia(r, s) && !(s.id === 'fotos' && r.fotos.length));
    if (esPre(r)) v.splice(0, v.length, ...v.filter(s => !['pres', 'oferta', 'fotos'].includes(s.id)));
    if (v.length) a.push([v[0].id, `No saldrán por estar vacías: ${v.map(s => titulo(r, s, true)).join(', ')}.`]);
    return a;
  }

  /* Resumen redactado solo con lo que está registrado. */
  function redactar(r) {
    const o = [`Se presenta el informe del trabajo${r.proyecto ? ' «' + r.proyecto + '»' : ''}${r.cliente.empresa ? ' realizado para ' + r.cliente.empresa : ''}${r.sitio ? ' en ' + r.sitio : ''}.`];
    PROBADAS.filter(p => r.sec.includes(p[0])).forEach(([id, t]) => { const c = contar(r, id); if (c.total) o.push(`- ${t}: ${c.total} en total; ${c.Pasa} pasan, ${c.Falla} fallan y ${c.Pendiente} están sin resultado.`); });
    [['rack', 'Áreas ordenadas', 'Completado', 'completadas'], ['patch', 'Cables documentados', 'Etiquetado', 'etiquetados']].forEach(([id, t, e, p]) => { const f = filas(r, id); if (r.sec.includes(id) && f.length) o.push(`- ${t}: ${f.length} en total; ${f.filter(x => x.estado === e).length} ${p}.`); });
    if (r.sec.includes('sinid') && filas(r, 'sinid').length) { const f = filas(r, 'sinid'), q = f.reduce((a, x) => a + Math.max(0, (num(x.tot) || 0) - (num(x.ide) || 0)), 0); o.push(`- Puntos sin identificar: ${f.length} ${f.length === 1 ? 'caso documentado' : 'casos documentados'}${q ? `; ${q} ${q === 1 ? 'punto' : 'puntos'} por identificar` : ''}.`); }
    [['equipos', 'Equipos documentados'], ['vlans', 'Redes o VLAN documentadas'], ['wifi', 'Redes inalámbricas documentadas']].forEach(([id, t]) => { const n = filas(r, id).length; if (r.sec.includes(id) && n) o.push(`- ${t}: ${n}.`); });
    DATOS.SECCIONES.filter(s => s.total && r.sec.includes(s.id) && filas(r, s.id).length).forEach(s => o.push(`- ${rotulo(r, s)}: ${conTotal(s, total(r, s))}.`));
    const h = r.hallazgos.filter(x => x.t.trim() || x.d.trim());
    if (r.sec.includes('hallazgos') && h.length) o.push(`- Hallazgos: ${h.length}, de los cuales ${h.filter(x => x.sev === 'Crítico' || x.sev === 'Alto').length} son de prioridad crítica o alta.`);
    return o.join('\n');
  }
  return { esPre, titulo, palabras, sumas, cuadro, vacia, filas, galeria, paneles, etiqueta, dinero, fmt, html, cssPagina, revisar, redactar, esc, num, ocultar, tieneClaves, fecha };
})();

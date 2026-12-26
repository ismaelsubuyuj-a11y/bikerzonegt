/* Convierte los datos en el documento final. No modifica nada. */
window.INFORME = (function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const s = String(v ?? '').trim().replace(',', '.'); return s && isFinite(s) ? +s : null; };
  const lleno = f => Object.entries(f).some(([k, v]) => !['res', 'cat', 'estado', 'tipo', 'banda', 'seg'].includes(k) && String(v ?? '').trim()) || !!(f.tipo && !DATOS_OP.has(f.tipo));
  const DATOS_OP = new Set(DATOS.SECCIONES.find(s => s.id === 'fibra').cols.find(c => c.k === 'tipo').op);
  const filas = (r, id) => (r[id] || []).filter(lleno);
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
  const CLASE = { Pasa: 'ok', Completada: 'ok', Falla: 'mal', 'Crítico': 'mal', Alto: 'alto', Medio: 'med', 'En proceso': 'med', Pendiente: 'pen', Bajo: 'pen' };
  const chip = v => `<span class="chip ${CLASE[v] || 'pen'}">${esc(v)}</span>`;

  function contar(r, id) {
    const f = filas(r, id), c = { total: f.length, Pasa: 0, Falla: 0, Pendiente: 0 };
    f.forEach(x => c[x.res || 'Pendiente']++);
    return c;
  }
  const PROBADAS = [['puntos', 'Puntos de red'], ['fibra', 'Enlaces de fibra'], ['pruebas', 'Pruebas']];

  function vacia(r, s) {
    if (s.tipo === 'texto') return !String(r[s.id] || '').trim();
    if (s.tipo === 'tabla') return !filas(r, s.id).length;
    if (s.tipo === 'configs') return !r.configs.some(c => c.texto.trim());
    if (s.tipo === 'hallazgos') return !r.hallazgos.some(h => h.t.trim() || h.d.trim());
    return s.tipo === 'firmas' ? false : !r[s.id].length;
  }

  const CUERPO = {
    texto: (r, s) => texto(r[s.id]),
    normas: r => '<ul>' + r.normas.map(n => `<li>${esc(n)}</li>`).join('') + '</ul>',
    tabla(r, s) {
      const f = filas(r, s.id);
      /* Las columnas sin ningún dato no se imprimen. */
      const cols = s.cols.filter(c => f.some(x => String(x[c.k] ?? '').trim()));
      const w = cols.reduce((a, c) => a + c.w, 0);
      let h = '';
      if (PROBADAS.some(p => p[0] === s.id)) {
        const c = contar(r, s.id);
        h = `<p class="cuenta"><b>${c.total}</b> en total · <b>${c.Pasa}</b> pasan · <b>${c.Falla}</b> fallan · <b>${c.Pendiente}</b> sin resultado</p>`;
      }
      return h + `<table><colgroup>${cols.map(c => `<col style="width:${(c.w / w * 100).toFixed(2)}%">`).join('')}</colgroup><thead><tr>${cols.map(c => `<th${c.num ? ' class="n"' : ''}>${esc(c.l)}</th>`).join('')}</tr></thead><tbody>` +
        f.map(x => '<tr>' + cols.map(c => `<td${c.num ? ' class="n"' : ''}>${c.k === 'res' || c.k === 'estado' ? chip(x[c.k] || 'Pendiente') : esc(x[c.k])}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
    },
    configs: r => r.configs.filter(c => c.texto.trim()).map(c => `<div class="cfg"><h3>${esc(c.t || 'Configuración')}</h3>${c.nota ? `<p>${esc(c.nota)}</p>` : ''}<pre>${esc(r.ocultarClaves ? ocultar(c.texto) : c.texto)}</pre></div>`).join('') + (r.ocultarClaves && r.configs.some(c => tieneClaves(c.texto)) ? '<p class="pie-nota">Las credenciales se omiten en este documento por seguridad.</p>' : ''),
    hallazgos: r => r.hallazgos.filter(h => h.t.trim() || h.d.trim()).sort((a, b) => DATOS.SEV.indexOf(a.sev) - DATOS.SEV.indexOf(b.sev)).map(h => `<div class="hall"><h3>${chip(h.sev)} ${esc(h.t)}</h3>${texto(h.d)}${h.rec.trim() ? `<div class="rec"><b>Acción recomendada</b>${texto(h.rec)}</div>` : ''}</div>`).join(''),
    fotos: r => '<div class="fotos">' + r.fotos.map((f, i) => `<figure><img src="${esc(f.src)}" alt=""><figcaption><b>Foto ${i + 1}${f.fase !== 'General' ? ' · ' + esc(f.fase) : ''}</b> ${esc(f.pie)}</figcaption></figure>`).join('') + '</div>',
    firmas: (r, s, em) => `<p>Las partes dejan constancia de la entrega de este informe${r.fechaEntrega ? ' el ' + fecha(r.fechaEntrega) : ''}.</p>${r.obsEntrega.trim() ? '<h3>Observaciones de la entrega</h3>' + texto(r.obsEntrega) : ''}<div class="firmas">` +
      [['tecnico', 'Entrega', em.nombre], ['cliente', 'Recibe conforme', r.cliente.empresa]].map(([k, rol, emp]) => { const f = r.firmas[k]; return `<div><div class="trazo">${f.img ? `<img src="${esc(f.img)}" alt="Firma">` : ''}</div><b>${esc(f.nombre || (k === 'tecnico' ? r.tecnico : r.cliente.contacto) || ' ')}</b><span>${esc(f.cargo)}</span><span>${rol} · ${esc(emp)}</span></div>`; }).join('') + '</div>'
  };

  function html(r, em) {
    const secs = DATOS.SECCIONES.filter(s => !s.fija && r.sec.includes(s.id) && !vacia(r, s));
    const c = r.cliente;
    const ficha = [['Cliente', c.empresa], ['Contacto', c.contacto], ['Teléfono', c.tel], ['Correo', c.email], ['Lugar del trabajo', r.sitio || c.dir], ['Período de ejecución', [fecha(r.inicio), fecha(r.fin)].filter(Boolean).join(' al ')], ['Técnico responsable', r.tecnico], ['Orden o contrato', r.orden]].filter(x => x[1]);
    const cifras = PROBADAS.filter(p => r.sec.includes(p[0])).map(([id, t]) => [t, contar(r, id)]).filter(x => x[1].total);
    return `<article class="informe">
<section class="portada">
  <div class="p-cab"><img src="${window.LOGO || ''}" alt="${esc(em.nombre)}">${r.estado === 'Final' ? '' : '<span class="borr">BORRADOR</span>'}</div>
  <div class="p-tit"><span>${esc(DATOS.PLANTILLAS[r.tipo]?.t || 'Informe técnico')}</span><h1>${esc(r.titulo || 'Informe técnico')}</h1><p>${esc(r.proyecto)}</p></div>
  <div class="p-dat"><div><small>Preparado para</small><b>${esc(c.empresa || '—')}</b></div><div><small>Informe</small><b>${esc(r.numero)}</b></div><div><small>Fecha</small><b>${esc(fecha(r.fecha))}</b></div></div>
  <div class="p-pie"><b>${esc(em.nombre)}</b>${[em.nit && 'NIT ' + em.nit, em.dir, em.tel, em.email, em.web].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div>
</section>
<section class="ficha">
  <h2>Información del trabajo</h2>
  <dl>${ficha.map(x => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
  ${cifras.length ? `<h3>Resultados de las pruebas</h3><div class="cifras">${cifras.map(([t, n]) => `<div><b>${n.Pasa} de ${n.total}</b><span>${t}: pasan</span><small>${n.Falla} fallan · ${n.Pendiente} sin resultado</small></div>`).join('')}</div>` : ''}
  ${secs.length ? `<h3>Contenido</h3><ol class="indice">${secs.map(s => `<li><a href="#i-${s.id}">${s.t}</a></li>`).join('')}</ol>` : ''}
</section>
${secs.map((s, i) => `<section class="sec s-${s.tipo}" id="i-${s.id}"><h2><i>${i + 1}</i>${s.t}</h2>${CUERPO[s.tipo](r, s, em)}</section>`).join('')}
</article>`;
  }

  /* Encabezado y numeración de página del PDF. */
  function cssPagina(r, em) {
    const q = s => '"' + String(s || '').replace(/[\\"<>\n\r]/g, ' ') + '"';
    const f = 'font:500 8pt Inter,Arial,sans-serif;color:#667085;';
    return `@page{size:letter;margin:20mm 17mm 18mm;@top-left{content:${q(em.nombre)};${f}}@top-right{content:${q(r.numero + (r.estado === 'Final' ? '' : ' · BORRADOR'))};${f}}@bottom-left{content:${q(r.cliente.empresa)};${f}}@bottom-right{content:"Página " counter(page) " de " counter(pages);${f}}}@page :first{margin:0;@top-left{content:none}@top-right{content:none}@bottom-left{content:none}@bottom-right{content:none}}`;
  }

  /* Lista de pendientes antes de entregar. */
  function revisar(r) {
    const a = [], on = id => r.sec.includes(id);
    if (!r.cliente.empresa.trim()) a.push(['general', 'Falta el nombre del cliente.']);
    if (!r.tecnico.trim()) a.push(['general', 'Falta el técnico responsable.']);
    if (r.inicio && r.fin && r.fin < r.inicio) a.push(['general', 'La fecha final es anterior a la de inicio.']);
    DATOS.SECCIONES.filter(s => !s.fija && on(s.id) && vacia(r, s)).forEach(s => a.push([s.id, `«${s.t}» está vacía y no saldrá en el informe.`]));
    PROBADAS.filter(p => on(p[0])).forEach(([id, t]) => {
      const c = contar(r, id);
      if (c.Pendiente) a.push([id, `${t}: ${c.Pendiente} sin resultado.`]);
      if (c.Falla) a.push([id, `${t}: ${c.Falla} con falla. Explica la corrección en Hallazgos o Recomendaciones.`]);
      const v = {}; if (id !== 'pruebas') filas(r, id).forEach(x => { const k = (x.id || '').trim().toUpperCase(); if (k) v[k] = (v[k] || 0) + 1; });
      const d = Object.keys(v).filter(k => v[k] > 1);
      if (d.length) a.push([id, `${t}: identificadores repetidos (${d.slice(0, 5).join(', ')}).`]);
    });
    if (on('puntos')) { const l = filas(r, 'puntos').filter(x => num(x.long) > 90).map(x => x.id || '?'); if (l.length) a.push(['puntos', `Más de 90 m: ${l.slice(0, 8).join(', ')}. Confirma la medida.`]); }
    if (on('fibra')) { const l = filas(r, 'fibra').filter(x => num(x.perd) !== null && num(x.lim) !== null && x.res === 'Pasa' && num(x.perd) > num(x.lim)).map(x => x.id || '?'); if (l.length) a.push(['fibra', `Marcados como «Pasa» con pérdida mayor al límite: ${l.join(', ')}.`]); }
    if (on('configs') && !r.ocultarClaves && r.configs.some(c => tieneClaves(c.texto))) a.push(['configs', 'Las configuraciones muestran contraseñas.']);
    if (on('fotos')) { const n = r.fotos.filter(f => !f.pie.trim()).length; if (n) a.push(['fotos', `${n} foto(s) sin descripción.`]); }
    return a;
  }

  /* Resumen redactado solo con lo que está registrado. */
  function redactar(r) {
    const o = [`Se presenta el informe del trabajo${r.proyecto ? ' «' + r.proyecto + '»' : ''}${r.cliente.empresa ? ' realizado para ' + r.cliente.empresa : ''}${r.sitio ? ' en ' + r.sitio : ''}.`];
    PROBADAS.filter(p => r.sec.includes(p[0])).forEach(([id, t]) => { const c = contar(r, id); if (c.total) o.push(`- ${t}: ${c.total} registrados; ${c.Pasa} pasan, ${c.Falla} fallan y ${c.Pendiente} están sin resultado.`); });
    [['equipos', 'Equipos documentados'], ['vlans', 'Redes o VLAN documentadas'], ['wifi', 'Redes inalámbricas documentadas']].forEach(([id, t]) => { const n = filas(r, id).length; if (r.sec.includes(id) && n) o.push(`- ${t}: ${n}.`); });
    const h = r.hallazgos.filter(x => x.t.trim() || x.d.trim());
    if (r.sec.includes('hallazgos') && h.length) o.push(`- Hallazgos: ${h.length}, de los cuales ${h.filter(x => x.sev === 'Crítico' || x.sev === 'Alto').length} son de prioridad crítica o alta.`);
    return o.join('\n');
  }
  return { html, cssPagina, revisar, redactar, esc, num, ocultar, tieneClaves, fecha };
})();

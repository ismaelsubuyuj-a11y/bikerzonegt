/* Vista previa por enlace: copia sin datos sensibles, ventana para compartir y observaciones recibidas. */
window.COMPARTIR = (function () {
  const { esc, ocultar } = INFORME, tipoDe = Object.fromEntries(DATOS.SECCIONES.map(s => [s.id, s]));
  /* En textos libres solo se tapa lo escrito como «clave: valor», para no dañar frases normales. */
  const SUELTA = /\b((?:contraseñas?|claves?|password|passwd|passphrase|pwd|psk)\b[^:=\n.;]{0,40}|pin\s*)([:=]\s*)(?!••)("[^"]*"|\S+)/gi;
  const tapar = v => typeof v === 'string' ? (v.startsWith('nube:') ? v : v.replace(SUELTA, '$1$2••••••')) : Array.isArray(v) ? v.map(tapar) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tapar(x)])) : v;
  /* Lo que sale del equipo hacia el enlace: sin contraseñas, sin firmas dibujadas y sin los apartados quitados. */
  function depurar(d) {
    const x = structuredClone(d), en = id => x.sec.includes(id); if (!en('fotos')) x.fotos = x.fotos.filter(f => DATOS.SECCIONES.some(s => (s.areas || s.mini) && en(s.id) && f.ref.startsWith(s.id + '.')));
    const conFoto = new Set(x.fotos.map(f => f.ref).filter(Boolean));
    DATOS.SECCIONES.forEach(s => {
      if (s.fija || s.id === 'fotos' || en(s.id)) return;
      if (s.tipo === 'oferta') DATOS.OFERTA.forEach(([k]) => { x[k] = ''; });
      else if (s.tipo === 'texto') x[s.id] = '';
      else if (s.tipo === 'tabla') x[s.id] = (x[s.id] || []).filter(f => f._k && conFoto.has(s.id + '.' + f._k)).map(f => Object.fromEntries(['_k', ...(DATOS.FOTO[s.id] || [])].map(k => [k, f[k]])));
      else if (Array.isArray(x[s.id])) x[s.id] = [];
    });
    if (!en('firmas')) { x.obsEntrega = ''; x.fechaEntrega = ''; Object.values(x.firmas).forEach(f => { f.nombre = f.cargo = ''; }); }
    Object.values(x.firmas).forEach(f => { f.img = ''; });
    x.configs = x.configs.map(c => ({ t: ocultar(c.t), nota: ocultar(c.nota), texto: ocultar(c.texto) })); x.ocultarClaves = true;
    return tapar(x);
  }
  const cuando = f => new Date(f).toLocaleString('es-GT', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }), dia = f => new Date(f).toLocaleDateString('es-GT', { day: 'numeric', month: 'long' });
  const nombreSec = id => id === 'general' ? 'Todo el informe' : tipoDe[id]?.t || 'Todo el informe';

  /* Compara contra lo último publicado; las respuestas antiguas solo tienen la fecha del cambio. */
  const cambioDesde = (o, r) => { const c = NUBE.compartido(r.id); return o.huella ? !!c?.huella && c.huella !== o.huella : o.tipo === 'visto' && o.mod < r.mod; };
  const lineaDe = o => 'Firmado en línea el ' + new Date(o.creado).toLocaleString('es-GT', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  /* ---- Observaciones dentro del editor ---- */
  const pendientes = (id, sec) => NUBE.observaciones(id).filter(o => o.tipo === 'observacion' && !o.resuelta && (!sec || o.seccion === sec));
  const item = (o, conSec) => `<li class="${o.resuelta ? 'lista-ya' : ''}"><div><b>${esc(o.autor)}</b> <small>${cuando(o.creado)}</small>${conSec ? `<button class="enlace" data-a="sec" data-v="${esc(tipoDe[o.seccion] ? o.seccion : 'general')}">${esc(nombreSec(o.seccion))}</button>` : ''}<p>${esc(o.texto)}</p></div><button class="btn s" data-a="obsLista" data-v="${esc(o.id)}">${o.resuelta ? 'Reabrir' : 'Marcar atendida'}</button></li>`;
  const deSec = (id, sec) => { const l = pendientes(id, sec); return l.length ? `<div class="obs"><h3>${l.length === 1 ? '1 observación' : l.length + ' observaciones'} por atender</h3><ul>${l.map(o => item(o)).join('')}</ul></div>` : ''; };
  function resumen(r) {
    const l = NUBE.observaciones(r.id), v = l.filter(o => o.tipo === 'visto'), p = l.filter(o => o.tipo === 'observacion' && !o.resuelta), h = l.filter(o => o.tipo === 'observacion' && o.resuelta), f = l.filter(o => o.tipo === 'firma');
    return (f.length ? `<div class="obs bien"><ul>${f.map(o => { const ya = r.firmas.cliente.img && r.firmas.cliente.linea === lineaDe(o); return `<li><div><b>${esc(o.autor)} ${INFORME.palabras(r).firmo}</b> <small>${cuando(o.creado)}</small>${o.cargo ? `<p>${esc(o.cargo)}</p>` : ''}${cambioDesde(o, r) ? '<p><small>Cambiaste el documento después de esta firma. Pide que lo firme de nuevo.</small></p>' : ''}${ya ? '<p><small>La firma ya está puesta.</small></p>' : ''}</div><div class="acc">${ya ? '' : `<button class="btn s pri" data-a="usarFirma" data-v="${esc(o.id)}">Poner en el documento</button>`}<button class="btn s" data-a="quitarFirma" data-v="${esc(o.id)}">Descartar</button></div></li>`; }).join('')}</ul></div>` : '') +
      (v.length ? `<div class="obs bien">${v.map(o => `<p><b>Visto bueno de ${esc(o.autor)}</b> <small>${cuando(o.creado)}</small>${o.texto ? `<br>${esc(o.texto)}` : ''}${cambioDesde(o, r) ? '<br><small>Cambiaste el documento después de este visto bueno.</small>' : ''}</p>`).join('')}</div>` : '') +
      (p.length ? `<div class="obs"><h3>${p.length === 1 ? '1 observación' : p.length + ' observaciones'} por atender</h3><ul>${p.map(o => item(o, true)).join('')}</ul></div>` : '') +
      (h.length ? `<details class="obs ya"><summary>Observaciones atendidas (${h.length})</summary><ul>${h.map(o => item(o, true)).join('')}</ul></details>` : '');
  }
  const chapa = (id, sec) => { const n = pendientes(id, sec).length; if (n) return `<em class="n-obs">${n === 1 ? '1 observación' : n + ' observaciones'}</em>`; if (!sec && NUBE.observaciones(id).some(o => o.tipo === 'firma')) return '<em class="n-obs bien">Firmado</em>'; return !sec && NUBE.observaciones(id).some(o => o.tipo === 'visto') ? '<em class="n-obs bien">Visto bueno</em>' : ''; };

  /* ---- Ventana para compartir ---- */
  let d = null, r = null, pin = '', avisar = () => {}, finalizar = async () => {};
  const enlace = c => new URL('vista.html', location.href.split(/[?#]/)[0]).href + '#' + c.token;
  const azar = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
  const plazos = `<label>El enlace vence en<select id="cDias"><option value="7">7 días</option><option value="15">15 días</option><option value="30">30 días</option></select></label>`;
  function pintar() {
    const c = NUBE.compartido(r.id), vencio = c && new Date(c.vence) < new Date(), w = INFORME.palabras(r);
    d.innerHTML = `<div class="c-cab"><h2 id="c-t">Compartir vista previa</h2><button class="btn s" data-c="cerrar">Cerrar</button></div>` + (!c
      ? `<p>Quien reciba el enlace verá el ${w.doc} sin tener cuenta y podrá dejar observaciones o su visto bueno. No podrá modificarlo.</p><div class="uno">${plazos}<label class="chk"><input type="checkbox" id="cPin" checked>Pedir un PIN para abrirlo</label><label class="chk"><input type="checkbox" id="cFir" ${r.estado === 'Final' ? 'checked' : ''}>Permitir que firme ${w.de}</label></div>${r.estado === 'Final' ? '' : `<p class="nota" id="cFin" hidden>Para firmarlo, el ${w.doc} pasará de Borrador a Final.</p>`}<p class="nota">Se ocultan las firmas y las contraseñas que la plataforma reconoce. Revisa que no haya otras en textos o fotos.</p><p class="error" role="alert"></p><button class="btn pri" data-c="crear">Crear enlace</button>`
      : vencio ? `<p>El enlace venció el ${dia(c.vence)}. Si lo renuevas, vuelve a funcionar el mismo.</p><div class="uno">${plazos}</div><p class="error" role="alert"></p><div class="acc abajo"><button class="btn pri" data-c="renovar">Renovar</button><button class="btn rojo" data-c="dejar">Eliminar enlace</button></div>`
      : `<label>Enlace<input id="cUrl" readonly value="${esc(enlace(c))}"></label><div class="acc abajo"><button class="btn pri" data-c="copiar">Copiar enlace</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${c.firma ? `${w.Doc} ${r.numero} para revisar y firmar ${w.de}` : `Vista previa del ${w.doc} ${r.numero}`}: ${enlace(c)}`)}">Enviar por WhatsApp</a><a class="btn" target="_blank" rel="noopener" href="${esc(enlace(c))}">Ver</a></div>
        ${pin ? `<div class="c-pin"><span>PIN</span><b>${pin}</b><button class="btn s" data-c="copiarPin">Copiar</button><p>Anótalo y envíalo aparte del enlace. No se volverá a mostrar.</p></div>` : `<p class="nota">${c.pin ? 'Tiene PIN.' : 'No tiene PIN: cualquiera que reciba el enlace puede abrirlo.'} <button class="enlace" data-c="pin">${c.pin ? 'Crear otro PIN' : 'Agregar PIN'}</button></p>`}
        <div class="c-fir"><div><b>${w.firma}</b><span>${!c.firma ? 'Quien abra el enlace no puede firmar.' : r.estado !== 'Final' ? `En pausa: el ${w.doc} está en Borrador.` : 'Puede firmar desde el enlace.'}</span></div>${c.firma && r.estado !== 'Final' ? '<button class="btn s pri" data-c="firmaSi">Pasar a Final</button>' : ''}<button class="btn s" data-c="${c.firma ? 'firmaNo' : 'firmaSi'}">${c.firma ? 'Desactivar' : 'Pedir firma'}</button></div>
        <p class="c-uso">Vence el ${dia(c.vence)}. ${c.aperturas ? `Se ha abierto ${c.aperturas === 1 ? 'una vez' : c.aperturas + ' veces'}; la última, ${cuando(c.ultima)}.` : 'Todavía no se ha abierto.'}</p><p class="nota">Muestra los cambios que se van guardando en la nube.</p><p class="error" role="alert"></p><button class="btn rojo" data-c="dejar">Dejar de compartir</button>`);
  }
  async function copiar(t, b) { try { await navigator.clipboard.writeText(t); const v = b.textContent; b.textContent = 'Copiado'; setTimeout(() => { b.textContent = v; }, 1800); } catch (e) { d.querySelector('.error').textContent = 'No se pudo copiar. Selecciona el texto y cópialo.'; } }
  const H = {
    cerrar() { d.close(); }, copiar(b) { copiar(d.querySelector('#cUrl').value, b); }, copiarPin(b) { copiar(pin, b); },
    async crear() { const p = d.querySelector('#cPin').checked ? azar() : '', f = d.querySelector('#cFir').checked, n = +d.querySelector('#cDias').value; if (f) await finalizar(r); await NUBE.compartir(r.id, n, p, f); pin = p; },
    async firmaSi() { await finalizar(r); await NUBE.pedirFirma(r.id, true); }, async firmaNo() { await NUBE.pedirFirma(r.id, false); },
    async renovar() { await NUBE.cambiarEnlace(r.id, { dias: +d.querySelector('#cDias').value }); },
    async pin() { const p = azar(); await NUBE.cambiarEnlace(r.id, { pin: p }); pin = p; },
    async dejar() { if (!confirm('El enlace dejará de funcionar. Las observaciones recibidas se conservan. ¿Continuar?')) return; await NUBE.dejarDeCompartir(r.id); pin = ''; }
  };
  async function abrir(informe) {
    r = informe; pin = '';
    if (!d) {
      d = document.createElement('dialog'); d.id = 'compartir'; d.setAttribute('aria-labelledby', 'c-t'); document.body.append(d);
      d.addEventListener('click', async e => {
        const b = e.target.closest('[data-c]'); if (!b || b.disabled) return; const k = b.dataset.c; if (['cerrar', 'copiar', 'copiarPin'].includes(k)) return H[k](b);
        const t = b.textContent; b.disabled = true; b.textContent = 'Un momento…';
        try { await H[k](); pintar(); avisar(); } catch (x) { console.warn(x); b.disabled = false; b.textContent = t; d.querySelector('.error').textContent = x.claro || 'No se pudo completar. Revisa tu conexión e intenta de nuevo.'; }
      });
      d.addEventListener('change', e => { const n = d.querySelector('#cFin'); if (e.target.id === 'cFir' && n) n.hidden = !e.target.checked; });
      d.addEventListener('close', () => { pin = ''; });
    }
    pintar(); d.showModal(); try { await NUBE.mirarObs(); if (d.open && NUBE.compartido(r.id)) pintar(); } catch (e) { console.warn(e); }
  }
  return { normal: x => x, depurar, abrir, resumen, deSec, chapa, lineaDe, cambioDesde, alCambiar: (f, g) => { avisar = f; finalizar = g; } };
})();

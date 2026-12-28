/* Vista previa para quien recibe el enlace: leer, observar y dar el visto bueno. El código va después de «#» y no llega al servidor de la página. */
(function () {
  if (top !== self) { document.body.textContent = 'Abre este enlace directamente en tu navegador.'; return; }
  const { esc } = INFORME, $ = s => document.querySelector(s), vista = $('#vista'), token = location.hash.slice(1), K = 'vista-pin', guarda = { lee: () => { try { return sessionStorage.getItem(K) || ''; } catch (e) { return ''; } }, pon: v => { try { sessionStorage.setItem(K, v); } catch (e) {} } };
  let pin = guarda.lee(), R = null, em = null, obs = [], mod = 0, vence = '', autor = '', reloj = 0;
  const MAL = { no: ['Este enlace no está disponible', 'Puede haber vencido o el autor dejó de compartirlo. Pídele uno nuevo.'], error: ['No se pudo abrir el informe', 'Intenta de nuevo en unos minutos.'] };
  const cuando = f => new Date(f).toLocaleString('es-GT', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  let t; const aviso = (x, mal) => { const a = $('#aviso'); a.textContent = x; a.className = 'on' + (mal ? ' mal' : ''); clearTimeout(t); t = setTimeout(() => { a.className = ''; }, mal ? 6000 : 3000); };
  async function pedir(accion, mas = {}) { const r = await fetch(CC.url + '/functions/v1/vista-informe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion, token, pin, ...mas }) }); return r.json(); }
  function fin(k) { clearInterval(reloj); R = null; document.body.classList.remove('borrador'); $('#cambio').hidden = true; barra(); document.querySelectorAll('dialog').forEach(d => d.remove()); vista.innerHTML = `<div class="v-caja"><h1>${MAL[k][0]}</h1><p>${MAL[k][1]}</p>${k === 'error' ? '<button class="btn pri" data-v="otra">Intentar de nuevo</button>' : ''}</div>`; }
  function barra() { $('#barra').innerHTML = `<img src="${window.LOGO}" alt="Conéctate">` + (R ? `<div class="v-tit"><b>${esc(R.numero)}</b><span class="est ${R.estado === 'Final' ? 'fin' : ''}">Vista previa${R.estado === 'Final' ? '' : ' · Borrador'}</span></div><button class="btn" data-v="comentar" data-s="general">Comentar</button><button class="btn pri" data-v="visto">Dar visto bueno</button>` : ''); }
  function pedirPin(txt) {
    barra(); vista.innerHTML = `<div class="v-caja"><h1>Escribe el PIN</h1><p>Te lo debe haber enviado quien compartió este informe.</p><form id="f-pin"><label><span class="oculto">PIN</span><input id="pin" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="PIN" required></label><p class="error" role="alert">${esc(txt || '')}</p><button class="btn pri">Abrir informe</button></form></div>`; $('#pin').focus();
  }
  async function abrir(accion = 'abrir') {
    if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return fin('no');
    let x; try { x = await pedir(accion); } catch (e) { console.warn(e); return R ? aviso('Sin conexión. Intenta de nuevo.', true) : fin('error'); }
    if (x.e === 'pin') return pedirPin(); if (x.e === 'mal') return pedirPin('Ese PIN no es correcto.'); if (x.e === 'bloqueado') return pedirPin('Demasiados intentos. Espera 15 minutos.'); if (x.e) return fin(MAL[x.e] ? x.e : 'error');
    guarda.pon(pin); const y = R ? scrollY : 0; R = x.datos; em = x.empresa; mod = x.mod; obs = x.obs; vence = x.vence;
    try { pintar(); } catch (e) { console.error(e); return fin('error'); } scrollTo(0, y); clearInterval(reloj); reloj = setInterval(mirar, 45000);
  }
  function pintar() {
    document.title = `Vista previa ${R.numero}`; document.body.classList.toggle('borrador', R.estado !== 'Final'); barra(); $('#cambio').hidden = true;
    vista.innerHTML = `<div class="v-guia"><p style="margin:0">Lee el informe y usa <b>Comentar</b> en el apartado que quieras corregir. Disponible hasta el ${new Date(vence).toLocaleDateString('es-GT', { day: 'numeric', month: 'long' })}.</p><div id="vb"></div></div><div class="hojas">${INFORME.html(R, em)}</div>`;
    document.querySelectorAll('.informe .ficha,.informe .sec').forEach(s => { const o = document.createElement('div'); o.className = 'v-obs'; o.dataset.s = s.id.replace(/^i-/, '') || 'general'; s.append(o); });
    let st = $('#pagina'); if (!st) { st = document.createElement('style'); st.id = 'pagina'; document.head.append(st); } st.textContent = INFORME.cssPagina(R, em); notas(); escalar();
  }
  function notas() {
    const v = obs.filter(o => o.tipo === 'visto'); $('#vb').innerHTML = v.map(o => `<div class="obs bien"><p><b>Visto bueno de ${esc(o.autor)}</b> <small>${cuando(o.creado)}</small>${o.texto ? '<br>' + esc(o.texto) : ''}${o.mod < mod ? '<br><small>El informe cambió después de este visto bueno.</small>' : ''}</p></div>`).join('');
    const hay = new Set([...document.querySelectorAll('.v-obs')].map(e => e.dataset.s));
    document.querySelectorAll('.v-obs').forEach(e => { const s = e.dataset.s, l = obs.filter(o => o.tipo === 'observacion' && (hay.has(o.seccion) ? o.seccion : 'general') === s); e.innerHTML = `${l.length ? `<ul>${l.map(o => `<li class="${o.resuelta ? 'ya' : ''}"><b>${esc(o.autor)}</b> <small>${cuando(o.creado)}${o.resuelta ? ' · Atendida' : ''}</small><p>${esc(o.texto)}</p></li>`).join('')}</ul>` : ''}<button class="btn s" data-v="comentar" data-s="${s}" aria-label="Comentar ${s === 'general' ? 'el informe' : esc(DATOS.SECCIONES.find(x => x.id === s)?.t || '')}">Comentar</button>`; });
  }
  async function mirar() {
    if (document.hidden || !R) return; let x; try { x = await pedir('mirar'); } catch (e) { return; } if (x.e === 'no') return fin('no'); if (x.e) return; obs = x.obs; vence = x.vence; notas();
    if (x.mod !== mod) { const c = $('#cambio'); c.innerHTML = 'El informe tiene cambios nuevos <button class="btn s" data-v="cambios">Ver cambios</button>'; c.hidden = false; }
  }
  function escribir(s, visto) {
    const d = document.createElement('dialog'), sec = DATOS.SECCIONES.find(x => x.id === s); d.className = 'v-dlg'; d.setAttribute('aria-labelledby', 'v-t');
    d.innerHTML = `<form><h2 id="v-t">${visto ? 'Dar visto bueno' : 'Comentar: ' + esc(sec && !sec.fija ? sec.t : 'todo el informe')}</h2>${visto ? '<p>Indica que revisaste esta vista previa y estás de acuerdo. No sustituye la firma de recibido.</p>' : ''}<label>Tu nombre${visto ? ' y cargo' : ''}<input id="vA" maxlength="120" autocomplete="name" required value="${esc(autor)}"></label><label>${visto ? 'Comentario (opcional)' : 'Observación'}<textarea id="vT" rows="4" maxlength="1500" ${visto ? '' : 'required'} placeholder="${visto ? '' : 'Ej. Falta la foto del rack principal'}"></textarea></label><p>Tu nombre y comentario los verán el autor y quienes tengan este enlace.</p><p class="error" role="alert"></p><div class="acc"><button type="button" class="btn" data-x>Cancelar</button><button class="btn pri">${visto ? 'Dar visto bueno' : 'Enviar'}</button></div></form>`;
    document.body.append(d); d.onclose = () => d.remove(); d.querySelector('[data-x]').onclick = () => d.close(); d.showModal(); if (autor) d.querySelector('#vT').focus();
    d.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const b = d.querySelector('.pri'), q = d.querySelector('.error'), a = d.querySelector('#vA').value.trim(), tx = d.querySelector('#vT').value.trim(), et = b.textContent; if (a.length < 2) { q.textContent = 'Escribe tu nombre.'; return; } if (!visto && !tx) { q.textContent = 'Escribe la observación.'; return; } q.textContent = ''; b.disabled = true; b.textContent = 'Enviando…';
      try { const x = await pedir('comentar', { obs: { tipo: visto ? 'visto' : 'observacion', seccion: s, autor: a, texto: tx, mod } }); if (x.e === 'no') return fin('no'); if (x.e) { q.textContent = { espera: 'Se enviaron muchas observaciones seguidas. Espera un minuto.', lleno: 'Este informe ya no admite más observaciones.' }[x.e] || 'No se pudo enviar. Intenta de nuevo.'; } else { autor = a; obs = x.obs; notas(); d.close(); return aviso(visto ? 'Visto bueno enviado. Gracias.' : 'Observación enviada'); } }
      catch (y) { console.warn(y); q.textContent = 'Sin conexión. Tu texto sigue aquí; intenta de nuevo.'; } b.disabled = false; b.textContent = et;
    };
  }
  function escalar() { const i = $('.hojas .informe'); if (i) { i.style.zoom = 1; if (innerWidth > 820) i.style.zoom = Math.min(1, $('.hojas').clientWidth / i.offsetWidth); } }
  addEventListener('resize', escalar); addEventListener('beforeprint', () => { const i = $('.informe'); if (i) i.style.zoom = 1; }); addEventListener('afterprint', escalar); addEventListener('hashchange', () => location.reload()); document.addEventListener('visibilitychange', mirar);
  document.addEventListener('submit', e => { if (e.target.id !== 'f-pin') return; e.preventDefault(); pin = $('#pin').value.trim(); const b = e.target.querySelector('.btn'); b.disabled = true; b.textContent = 'Abriendo…'; abrir(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = b.dataset.v; if (k === 'comentar') escribir(b.dataset.s); if (k === 'visto') escribir('general', true); if (k === 'cambios') { b.disabled = true; abrir('traer'); } if (k === 'otra') abrir(); });
  abrir();
})();

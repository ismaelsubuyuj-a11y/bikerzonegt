(function () {
  /* Nadie debe poder mostrar la plataforma dentro de otra página para engañar al usuario. */
  if (top !== self) { document.body.textContent = 'Abre esta página directamente en conectategt.online/informes'; return; }
  const { CLASIF, IVA, FOTO, SECCIONES, NORMAS, PLANTILLAS, SEV, FASES } = DATOS, { esc, num } = INFORME;
  const $ = s => document.querySelector(s), vista = $('#vista'), barra = $('#barra');
  let mi = 0, ms = null, uniendo = false;
  let R = null, sec = '', paso = 1, mas = false, modo = 'lista', reloj = null, listado = [], pant = 0;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const def = id => SECCIONES.find(s => s.id === id);

  let tAviso;
  function aviso(t, mal) { const a = $('#aviso'); a.textContent = t; a.className = 'on' + (mal ? ' mal' : ''); clearTimeout(tAviso); tAviso = setTimeout(() => a.className = '', mal ? 6000 : 2600); }

  /* ---------- Datos ---------- */
  async function siguiente(tipo) {
    const pre = (tipo === 'presupuesto' ? 'PRE-' : 'INF-') + new Date().getFullYear() + '-';
    const m = (await ALMACEN.indice()).reduce((a, r) => { const x = String(r.numero).startsWith(pre) ? parseInt(String(r.numero).slice(pre.length), 10) : 0; return Math.max(a, x || 0); }, 0);
    return pre + String(m + 1).padStart(3, '0');
  }
  const base = () => {
    const r = { v: 1, id: uid(), tipo: 'completo', numero: '', titulo: '', proyecto: '', estado: 'Borrador', fecha: hoy(), inicio: '', fin: '', sitio: '', tecnico: '', orden: '', nog: '', version: '1.0', clasif: CLASIF[0], reviso: '', aprobo: '', iva: IVA[0], impuesto: DATOS.IMPUESTO[0], descuento: '', validez: '', plazo: '', pago: '', respaldo: '', condiciones: '', autoMapa: true, mapas: [], cliente: { empresa: '', dep: '', contacto: '', cargo: '', tel: '', email: '', dir: '', nit: '' }, sec: [], normas: [], configs: [], hallazgos: [], fotos: [], ocultarClaves: true, fechaEntrega: '', obsEntrega: '', firmas: { tecnico: { nombre: '', cargo: '', img: '' }, cliente: { nombre: '', cargo: '', img: '' }, visto: { nombre: '', cargo: '', img: '' } }, mod: Date.now() };
    SECCIONES.forEach(s => { if (s.tipo === 'texto') r[s.id] = ''; if (s.tipo === 'tabla') r[s.id] = []; });
    return r;
  };
  /* Ajusta un informe importado a la forma esperada; descarta lo que no encaje. */
  function normalizar(x) {
    if (!x || typeof x !== 'object' || !Array.isArray(x.sec)) return null;
    const r = base(), s = v => v == null || typeof v === 'object' ? '' : String(v);
    const img = v => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s(v)) ? v : '';
    Object.keys(r).forEach(k => { if (typeof r[k] === 'string' && k in x) r[k] = s(x[k]); });
    r.id = /^[a-z0-9]+$/.test(r.id) ? r.id : uid();
    if (!Object.hasOwn(PLANTILLAS, r.tipo)) r.tipo = 'completo';
    if (r.estado !== 'Final') r.estado = 'Borrador';
    Object.keys(r.cliente).forEach(k => r.cliente[k] = s(x.cliente?.[k]));
    r.sec = SECCIONES.filter(d => !d.fija && x.sec.includes(d.id)).map(d => d.id);
    const arr = v => Array.isArray(v) ? v.filter(f => f && typeof f === 'object') : [];
    SECCIONES.filter(d => d.tipo === 'tabla').forEach(d => r[d.id] = arr(x[d.id]).map(f => Object.fromEntries(d.cols.filter(c => !c.calc).map(c => [c.k, c.op && !c.op.includes(f[c.k]) ? c.op[0] : s(f[c.k])]).concat(/^[a-z0-9]+$/.test(s(f._k)) ? [['_k', f._k]] : [], Object.hasOwn(MAPA.TIPOS, s(f._i)) ? [['_i', f._i]] : []))));
    r.normas = Array.isArray(x.normas) ? x.normas.map(s).filter(Boolean) : [];
    r.configs = arr(x.configs).map(c => ({ t: s(c.t), nota: s(c.nota), texto: s(c.texto) }));
    r.hallazgos = arr(x.hallazgos).map(h => ({ sev: SEV.includes(h.sev) ? h.sev : 'Medio', t: s(h.t), d: s(h.d), rec: s(h.rec) }));
    r.fotos = arr(x.fotos).map(f => ({ src: img(f.src), pie: s(f.pie), fase: FASES.includes(f.fase) ? f.fase : 'General', ref: /^[a-z]+\.[a-z0-9]+$/.test(s(f.ref)) ? f.ref : '' })).filter(f => f.src);
    if (!CLASIF.includes(r.clasif)) r.clasif = CLASIF[0];
    if (!IVA.includes(r.iva)) r.iva = IVA[0];
    if (!DATOS.IMPUESTO.includes(r.impuesto)) r.impuesto = DATOS.IMPUESTO[0];
    r.mapas = arr(x.mapas).map(m => {
      const xy = v => Math.min(20000, Math.max(0, Math.round(+v) || 60)), fo = m.fondo && img(m.fondo.src) && +m.fondo.w > 0 && +m.fondo.h > 0;
      const nodos = arr(m.nodos).map(n => ({ id: s(n.id), tipo: Object.hasOwn(MAPA.TIPOS, n.tipo) ? n.tipo : 'otro', n: s(n.n), ip: s(n.ip), det: s(n.det), cant: s(n.cant), x: xy(n.x), y: xy(n.y), ...(s(n.k) && { k: s(n.k) }), ...(Object.hasOwn(MAPA.TIPOS, s(n.ic)) && { ic: n.ic }), ...(n.sin === true && { sin: true }) })), ids = new Set(nodos.map(n => n.id));
      return { t: s(m.t), nota: s(m.nota), ancha: !!m.ancha, auto: m.auto === true, mano: m.mano === true, oc: Array.isArray(m.oc) ? m.oc.map(s) : [], fondo: fo ? { src: m.fondo.src, w: +m.fondo.w, h: +m.fondo.h } : null, nodos, enlaces: arr(m.enlaces).filter(e => ids.has(e.a) && ids.has(e.b)).map(e => ({ a: e.a, b: e.b, tipo: Object.hasOwn(MAPA.ENLACES, e.tipo) ? e.tipo : 'Cobre', et: s(e.et), sug: !!e.sug, ...(s(e.au) && { au: s(e.au) }), ...(e.pt === true && { pt: true }) })) };
    });
    r.ocultarClaves = x.ocultarClaves !== false; r.autoMapa = x.autoMapa !== false;
    ['tecnico', 'cliente', 'visto'].forEach(k => { const f = x.firmas?.[k] || {}; r.firmas[k] = { nombre: s(f.nombre), cargo: s(f.cargo), img: img(f.img), ...(s(f.linea) && { linea: s(f.linea).slice(0, 80) }) }; });
    r.mod = +x.mod || Date.now();
    return r;
  }
  const estadoG = t => { const e = $('#guardado'); if (e) e.textContent = t; };
  const textoGuardado = () => NUBE.uid() === ALMACEN.uid ? NUBE.estado().t || 'Guardado' : 'Guardado en este equipo';
  function cambio() { if (!R) return; R.mod = Date.now(); contar(); estadoG('Guardando…'); clearTimeout(reloj); reloj = setTimeout(guardar, 500); }
  async function guardar() {
    clearTimeout(reloj); reloj = null;
    if (!R) return true;
    try { await ALMACEN.guardar(R); estadoG(textoGuardado()); NUBE.pronto(); return true; }
    catch (e) { console.error(e); estadoG('Sin guardar'); aviso('No se pudo guardar. Puede faltar espacio en el dispositivo: descarga una copia ahora.', true); return false; }
  }
  const asegurar = () => reloj ? guardar() : Promise.resolve(true);
  addEventListener('pagehide', asegurar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) asegurar(); });
  function bajar(nombre, obj) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: 'application/json' }));
    a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const archivo = r => [r.numero, r.cliente.empresa, r.titulo].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 120);

  /* ---------- Pantallas ---------- */
  const TIT = 'Informes técnicos · Conéctate';
  const SALIR = '<button class="btn salir" data-a="salir" aria-label="Cerrar sesión" title="Cerrar sesión"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></svg><span>Cerrar sesión</span></button>';
  const logo = () => `<button class="marca" data-a="inicio" title="Ir al inicio"><img src="${window.LOGO}" alt="Conéctate" width="107" height="38"><b>Informes técnicos</b></button>`;
  function pintarPortada() {
    if (modo === 'portada' && $('.inicio')) return;
    pant++; modo = 'portada'; R = null; document.title = TIT;
    barra.innerHTML = logo() + '<button class="btn pri" data-a="cuenta">Iniciar sesión</button>';
    vista.innerHTML = PORTADA.html(normalizar); PORTADA.animar();
  }
  /* Sin cuenta no hay informes: se muestra la presentación. */
  let filtro = '', dueno = null;
  const PUNTOS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
  const corta = f => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f || ''); return m ? `${+m[3]} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][m[2] - 1] || ''} ${m[1]}` : ''; };
  async function leerLista() {
    try {
      const [l, s] = await Promise.all([ALMACEN.indice(), ALMACEN.de(null).indice()]);
      return [l.sort((a, b) => (+b.mod || 0) - (+a.mod || 0)), s.length];
    } catch (e) { console.error(e); aviso('Este navegador no permite guardar datos. Prueba fuera del modo privado.', true); return [[], 0]; }
  }
  async function pintarLista() {
    const u = NUBE.cuenta(); if (!u) return pintarPortada();
    /* Si la lista ya está en pantalla solo se actualizan sus filas. */
    if (modo === 'lista' && $('#items') && dueno === u) {
      const mia = pant, [l, s] = await leerLista();
      if (mia === pant && modo === 'lista') { listado = l; pintarSueltos(s); items(); }
      return;
    }
    /* Si mientras se lee la lista se abre otra pantalla, no debe taparla. */
    const mia = ++pant; modo = 'lista'; R = null; dueno = u; filtro = ''; ALMACEN.usar(u); document.title = TIT;
    const [l, s] = await leerLista();
    if (mia !== pant) return;
    listado = l;
    barra.innerHTML = logo() + `<div class="acc"><button class="btn cta" data-a="cuenta">${CUENTA.avatar()}Mi cuenta</button>${SALIR}</div>`;
    vista.innerHTML = `<div class="cont">
      <h1>¿Qué vas a preparar?</h1>
      <div class="plant">${Object.entries(PLANTILLAS).filter(([, p]) => !p.oculta).map(([k, p]) => `<button data-a="nuevo" data-v="${k}"><i>${PORTADA.icono(p.icono)}</i><b>${p.t}</b></button>`).join('')}</div>
      <div id="sueltos"></div>
      <section class="lista"><div class="l-cab"><div><h2>Mis documentos</h2><span id="estado-nube">${esc(NUBE.estado().t)}</span></div>
      <div class="l-fil"><div class="filtros" role="group" aria-label="Filtrar por estado"></div><input id="buscar" type="search" placeholder="Buscar por cliente, número o título" aria-label="Buscar informe"></div></div>
      <div id="items"></div></section></div>`;
    pintarSueltos(s); items();
  }
  const pintarSueltos = n => { const c = $('#sueltos'); if (c) c.innerHTML = n ? `<div class="caja aviso-off">Hay ${n} informe(s) en este equipo que no están en tu cuenta. <button class="btn s" data-a="mover">Pasarlos a mi cuenta</button></div>` : ''; };
  function items() {
    const c = $('#items'); if (!c) return;
    const q = ($('#buscar')?.value || '').toLowerCase(), final = r => r.estado === 'Final', nF = listado.filter(final).length, nP = listado.filter(INFORME.esPre).length; if (filtro === 'pre' && !nP) filtro = '';
    const l = listado.filter(r => (!filtro || (filtro === 'pre' ? INFORME.esPre(r) : final(r) === (filtro === 'Final'))) && [r.numero, r.titulo, r.proyecto, r.cliente.empresa, INFORME.esPre(r) ? 'presupuesto' : ''].join(' ').toLowerCase().includes(q));
    const h = l.length ? l.map(r => `<div class="item" ${r.id === abriendo ? 'aria-busy="true"' : ''}><button class="abrir" data-a="abrir" data-v="${esc(r.id)}"><b>${esc(r.cliente.empresa || 'Sin cliente')} ${COMPARTIR.chapa(r.id)}</b><span class="i-p">${esc(r.proyecto || r.titulo)}</span><span class="i-n">${esc(r.numero)}</span><span class="i-f">${esc(corta(r.fecha))}</span></button><span class="est ${final(r) ? 'fin' : ''}">${final(r) ? 'Final' : 'Borrador'}</span><details class="menu"><summary aria-label="Más acciones para ${esc(r.numero)}">${PUNTOS}</summary><div><button data-a="compartir" data-v="${esc(r.id)}">Compartir vista previa</button><button data-a="duplicar" data-v="${esc(r.id)}">Usar como base</button><button data-a="copia" data-v="${esc(r.id)}">Descargar respaldo</button><button class="rojo" data-a="borrar" data-v="${esc(r.id)}">Eliminar</button></div></details></div>`).join('')
      : listado.length ? '<p class="vacio">Ningún informe coincide con la búsqueda.</p>'
      : !NUBE.leida() && !NUBE.estado().mal ? `<div class="espera" role="status"><span class="oculto">Cargando tus informes…</span>${'<div><i></i><i></i></div>'.repeat(4)}</div>`
      : '<p class="vacio">Aquí aparecerán tus informes y presupuestos. Elige un tipo arriba para empezar.</p>';
    if (c.anterior !== h) { c.innerHTML = c.anterior = h; }
    $('.l-fil').hidden = listado.length < 2;
    const f = [['', 'Todos', listado.length], ['Borrador', 'Borradores', listado.length - nF], ['Final', 'Finales', nF], ...(nP ? [['pre', 'Presupuestos', nP]] : [])].map(([v, t, n]) => `<button data-a="filtro" data-v="${v}" aria-pressed="${v === filtro}">${t} <span>${n}</span></button>`).join(''), g = $('.filtros');
    if (g.anterior !== f) { g.innerHTML = g.anterior = f; }
  }
  /* Lee un informe; si falta en este equipo o hay una versión más nueva, la trae primero. */
  let abriendo = null;
  async function traer(id) {
    let x = await ALMACEN.leer(id);
    if (!x || NUBE.vieja(id)) {
      abriendo = id; items();
      try { const d = NUBE.traer(id); await (x ? Promise.race([d, new Promise(ok => setTimeout(ok, 6000))]) : d); x = await ALMACEN.leer(id) || x; } catch (e) { console.warn(e); }
      if (abriendo === id) abriendo = null; items();
    }
    if (!x) aviso('Este informe todavía no está en este equipo. Conéctate a internet para abrirlo.', true);
    return x && normalizar(x);
  }

  /* ---------- Cuenta ---------- */
  function pintarAcceso(v, correo, error) {
    pant++; modo = 'cuenta'; barra.innerHTML = logo();
    vista.innerHTML = PORTADA.acceso(v, correo, error); PORTADA.animar(); scrollTo(0, 0);
    const i = [...vista.querySelectorAll('input')].find(x => !x.value); if (i && matchMedia('(pointer:fine)').matches) i.focus();
  }
  function pintarCuenta(e) {
    pant++; modo = 'cuenta'; barra.innerHTML = logo();
    const u = NUBE.cuenta(); if (e === 'clave' || !u) return pintarAcceso(e === 'clave' ? 'clave' : 'entrar');
    ALMACEN.usar(u); barra.innerHTML = logo() + SALIR;
    vista.innerHTML = CUENTA.html();
    scrollTo(0, 0);
  }
  /* Repinta la cuenta sin perder lo que se esté escribiendo. */
  function refrescarCuenta(siempre) {
    if (modo === 'lista') { const b = $('.cta .avatar'); if (b) b.outerHTML = CUENTA.avatar(); }
    if (modo !== 'cuenta' || !$('.ajustes')) return;
    const l = [...vista.querySelectorAll('form input')], y = scrollY, sucios = l.filter(i => i.value !== i.defaultValue).map(i => [i.form.dataset.form, i.name, i.value]);
    if (!siempre && (sucios.length || l.includes(document.activeElement) || document.querySelector('dialog[open]'))) return;
    vista.innerHTML = CUENTA.html(); sucios.forEach(([f, n, v]) => { const i = $(`[data-form=${f}] [name="${n}"]`); if (i) i.value = v; }); scrollTo(0, y);
  }
  async function guardarCuenta(f, k, d) {
    if (k === 'cambio') {
      const q = f.querySelector('.error'), b = f.querySelector('.btn.pri'), t = b.textContent, mal = (m, n) => { q.textContent = m; f.elements[n]?.select(); };
      q.textContent = '';
      if (d.nueva !== d.otra) return mal('Las contraseñas nuevas no coinciden.', 'otra');
      if (d.nueva === d.actual) return mal('La contraseña nueva debe ser distinta de la actual.', 'nueva');
      b.disabled = true; b.textContent = 'Guardando…';
      let x; try { x = await NUBE.nuevaClave(d.actual, d.nueva); } catch (e) { console.error(e); x = 'No hay conexión con el servidor.'; }
      b.disabled = false; b.textContent = t;
      if (x) return mal(x, /actual/.test(x) ? 'actual' : 'nueva');
      f.reset(); refrescarCuenta(true); return aviso('Contraseña actualizada');
    }
    Object.keys(d).forEach(n => { d[n] = d[n].trim(); });
    if (k === 'perfil') ALMACEN.guardarPerfil(d); else ALMACEN.guardarEmpresa({ ...ALMACEN.empresa(), ...d });
    [...f.elements].forEach(i => { if (i.name) i.defaultValue = i.value = d[i.name]; });
    NUBE.empresaCambio(k); refrescarCuenta(true); aviso(k === 'perfil' ? 'Perfil guardado' : 'Datos de la empresa guardados');
  }
  /* «Otro» sin escribir nada: vuelve el selector con lo que tenía. */
  document.addEventListener('focusout', e => { const t = e.target; if (t.matches?.('input[data-cb]') && !t.value.trim()) alSoltar(() => { if (t.isConnected) t.closest('td').innerHTML = celdaCon(sec, +t.dataset.cb); }); });
  document.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, k = f.dataset.form, b = f.querySelector('.btn.pri'), d = Object.fromEntries(new FormData(f)), t = b.textContent, q = f.querySelector('.error');
    if (f.closest('.ajustes')) return guardarCuenta(f, k, d);
    q.textContent = ''; b.disabled = true; b.textContent = { entrar: 'Entrando…', olvido: 'Enviando…', clave: 'Guardando…' }[k];
    let x; try { x = k === 'clave' ? await NUBE.cambiarClave(d.p) : k === 'olvido' ? await NUBE.recuperar(d.e.trim()) : await NUBE.entrar(d.e.trim(), d.p); } catch (y) { console.error(y); x = 'No hay conexión con el servidor.'; }
    b.disabled = false; b.textContent = t;
    if (x) { q.textContent = x; if (k !== 'olvido') $('#cl')?.select(); return; }
    if (k === 'olvido') return pintarAcceso('enviado', d.e.trim());
    if (f.dataset.form === 'clave') aviso('Contraseña actualizada');
    await pintarLista(); NUBE.sincronizar();
  });
  async function deNube(que, d) {
    if (que === 'estado') { const e = $('#estado-nube'); if (e) { e.textContent = NUBE.estado().t; if (!listado.length) items(); } if (R && !reloj) estadoG(textoGuardado()); }
    if (que === 'conflicto' && R && R.id === d.id) { R.id = d.nuevo; R.numero += ' (copia)'; const i = $('[data-k="numero"]'); if (i) i.value = R.numero; cambio(); }
    if (que === 'conflicto') aviso('Un informe también se modificó en otro dispositivo. Se conservaron las dos versiones.', true);
    if (que === 'obs') pintarObs();
    if (que === 'perfil') refrescarCuenta();
    if (que === 'datos' && modo === 'lista') pintarLista();
    if (que === 'clave') { await asegurar(); R = null; pintarCuenta('clave'); }
    if (que === 'sesion') { if (R) estadoG(textoGuardado()); else if (modo !== 'cuenta' || NUBE.uid()) { await pintarLista(); NUBE.sincronizar(); } }
  }

  /* ---------- Observaciones de la vista previa ---------- */
  /* Para pedir la firma, el informe queda en Final y con su apartado de firmas. */
  async function finalizar(q) {
    const r = R?.id === q.id ? R : await traer(q.id); if (!r) throw Object.assign(new Error('sin informe'), { claro: 'No se pudo abrir el informe. Revisa tu conexión.' });
    if (r.estado !== 'Final' || !r.sec.includes('firmas')) {
      r.estado = 'Final'; if (!r.sec.includes('firmas')) r.sec.push('firmas');
      if (r === R) { cambio(); if (!await asegurar()) throw new Error('sin guardar'); if (modo === 'ver') pintarVista(); } else { r.mod = Date.now(); await ALMACEN.guardar(r); listado = await ALMACEN.indice(); items(); }
    }
    q.estado = 'Final';
  }
  function pintarObs() {
    if (modo === 'lista') return items();
    if (!R) return;
    document.querySelectorAll('[data-obs]').forEach(e => { const h = e.dataset.obs === 'todo' ? COMPARTIR.resumen(R) : COMPARTIR.deSec(R.id, e.dataset.obs); if (e.anterior !== h) e.innerHTML = e.anterior = h; });
    document.querySelectorAll('[data-chapa]').forEach(e => { e.innerHTML = COMPARTIR.chapa(R.id, e.dataset.chapa); });
  }
  COMPARTIR.normal = normalizar; COMPARTIR.alCambiar(pintarObs, finalizar);
  setInterval(() => { if (!document.hidden && NUBE.uid() && NUBE.hayEnlaces()) NUBE.mirarObs().catch(e => console.warn(e)); }, 60000);

  /* ---------- Editor en cuatro pasos ---------- */
  const PASOS = ['Datos', 'Trabajo', 'Cierre', 'Entregar'];
  function barraEditor() {
    const n = modo === 'ver' ? 4 : paso;
    barra.innerHTML = logo() + `<ol class="paso-a-paso">${PASOS.map((p, i) => `<li ${i + 1 < n ? 'class="hecho"' : ''}><button data-a="paso" data-v="${i + 1}" ${i + 1 === n ? 'aria-current="step"' : ''}><i>${i + 1}</i>${p}</button></li>`).join('')}</ol><div class="acc"><span id="guardado">${esc(textoGuardado())}</span>${NUBE.cuenta() ? SALIR : ''}</div>`;
  }
  const lasDe = p => p === 3 ? DATOS.CIERRE.map(def) : SECCIONES.filter(s => DATOS.pasoDe(s.id) === p);
  const lleno = t => /^Sin /.test(t) ? '' : 'ok';
  function cuenta(s) {
    if (s.id === 'resumen' && !R.resumen.trim()) return 'Automático';
    if (s.tipo === 'firmas') { const n = Object.values(R.firmas).filter(f => f.img).length; return n ? n + (n > 1 ? ' firmas' : ' firma') : 'Sin firmar'; }
    if (INFORME.vacia(R, s)) return 'Sin llenar';
    const n = ['texto', 'oferta'].includes(s.tipo) ? 0 : s.tipo === 'tabla' ? INFORME.filas(R, s.id).length : R[s.id].length;
    return n || 'Listo';
  }
  const cual = () => `<p class="cual">${PORTADA.icono(PLANTILLAS[R.tipo]?.icono)}<span>${esc(PLANTILLAS[R.tipo]?.t || 'Informe')}</span><span>${esc(R.numero)}</span></p>`;
  function pintarEditor() {
    pant++; modo = 'editar'; barraEditor();
    const pie = `<div class="pasos">${paso > 1 ? `<button class="btn" data-a="paso" data-v="${paso - 1}">Atrás</button>` : '<span></span>'}<button class="btn pri" data-a="paso" data-v="${paso + 1}">Siguiente: ${PASOS[paso]}</button></div>`;
    if (paso === 1) { vista.innerHTML = `<div class="cont medio">${cual()}<h1>${INFORME.esPre(R) ? '¿A quién va dirigido?' : 'Datos del trabajo'}</h1><div data-obs="general">${COMPARTIR.deSec(R.id, 'general')}</div>${INFORME.esPre(R) ? PANEL.cliente() : PANEL.general()}${pie}</div>`; return; }
    const l = lasDe(paso), si = l.filter(s => R.sec.includes(s.id)), P = INFORME.esPre(R), no = l.filter(s => !R.sec.includes(s.id) && (P ? s.solo || ['alcance', 'normas', 'mapas', 'recomendaciones', 'garantia', 'fotos', 'firmas'].includes(s.id) : !s.solo));
    vista.innerHTML = `<div class="cont medio">${cual()}<h1>${P ? paso === 2 ? 'Qué se presupuesta' : 'Condiciones, fotos y aceptación' : paso === 2 ? 'Trabajo realizado' : 'Fotos, conclusiones y firmas'}</h1><p class="nota">Abre cada apartado y llena lo que necesites. Lo que quede vacío no sale en el ${INFORME.palabras(R).doc}.</p>
      <div class="bloques">${si.map(s => `<section class="bloque ${s.id === sec ? 'on' : ''}" id="b-${s.id}"><h2><button data-a="abrirSec" data-v="${s.id}" aria-expanded="${s.id === sec}">${INFORME.titulo(R, s, true)}<span class="e-obs" data-chapa="${s.id}">${COMPARTIR.chapa(R.id, s.id)}</span><span data-cuenta="${s.id}" class="${lleno(cuenta(s))}">${cuenta(s)}</span></button></h2>${s.id === sec ? '<div id="panel"></div>' : ''}</section>`).join('')}</div>
      ${no.length ? `<label class="mas-sec">¿Necesitas algo más?<select id="agregar"><option value="">Agregar otro apartado…</option>${[...new Set(no.map(s => s.g))].map(g => `<optgroup label="${g}">${no.filter(s => s.g === g).map(s => `<option value="${s.id}">${INFORME.titulo(R, s, true)}</option>`).join('')}</optgroup>`).join('')}</select></label>` : ''}${pie}</div>`;
    if (si.some(s => s.id === sec)) pintarSec();
  }
  const visibles = s => s.cols.filter(c => !c.x || mas || R[s.id].some(f => String(f[c.k] ?? '').trim()));
  const campo = (k, l, tipo, cl) => { const v = k.split('.').reduce((o, p) => o[p], R); return `<label class="${cl || ''}">${l}<input type="${tipo || 'text'}" data-k="${k}" value="${esc(v)}"></label>`; };
  const opc = (l, v) => l.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');

  const sumasHtml = () => INFORME.cuadro(R) + (INFORME.sumas(R).mal ? '<p class="error">El descuento no es válido. Escribe un monto (500) o un porcentaje (10 %).</p>' : '');
  const pieSumas = () => `<div class="caja q-tot"><div class="campos"><label>IVA<select data-k="impuesto">${opc(DATOS.IMPUESTO, R.impuesto)}</select></label><label>Descuento<input data-k="descuento" value="${esc(R.descuento)}" placeholder="Ej. 500 o 10 %"></label></div><div id="sumas" aria-live="polite">${sumasHtml()}</div></div>`;
  const PANEL = {
    cliente: () => `<div class="caja"><div class="campos">${campo('cliente.empresa', 'Cliente, empresa o institución', '', 'ancho')}${campo('cliente.contacto', 'Atención a')}${campo('cliente.cargo', 'Cargo')}${campo('cliente.tel', 'Teléfono', 'tel')}${campo('cliente.email', 'Correo', 'email')}${campo('cliente.nit', 'NIT')}${campo('cliente.dir', 'Dirección')}</div></div>
      <div class="caja"><h2 class="h-c">Presupuesto</h2><div class="campos">${campo('proyecto', 'Qué se presupuesta', '', 'ancho')}${campo('sitio', 'Lugar del trabajo', '', 'ancho')}${campo('tecnico', 'Elaborado por')}${campo('fecha', 'Fecha', 'date')}</div></div>
      <details class="caja"><summary>Más opciones (dependencia, NOG, número…)</summary><div class="campos abajo">${campo('cliente.dep', 'Unidad o dependencia')}${campo('nog', 'NOG de Guatecompras')}${campo('orden', 'Orden o referencia')}${campo('numero', 'Número')}${campo('version', 'Versión')}</div></details>`,
    oferta: () => `<div class="caja"><div class="campos">${DATOS.OFERTA.map(([k, l, ph]) => `<label class="${['validez', 'plazo'].includes(k) ? '' : 'ancho'}">${l}${['validez', 'plazo'].includes(k) ? `<input data-k="${k}" value="${esc(R[k])}" placeholder="${ph}">` : `<textarea rows="2" data-k="${k}" placeholder="${ph}">${esc(R[k])}</textarea>`}</label>`).join('')}</div></div>`,
    general: () => `<div class="caja"><div class="campos">${campo('cliente.empresa', 'Cliente o institución', '', 'ancho')}${campo('proyecto', 'Nombre del trabajo', '', 'ancho')}${campo('sitio', 'Lugar', '', 'ancho')}${campo('cliente.contacto', 'Dirigido a')}${campo('tecnico', 'Técnico responsable')}${campo('inicio', 'Inicio', 'date')}${campo('fin', 'Fin', 'date')}</div></div>
      <details class="caja"><summary>Más opciones (dependencia, NOG, contrato, revisión…)</summary><div class="campos abajo">${campo('cliente.dep', 'Unidad o dependencia')}${campo('cliente.cargo', 'Cargo del destinatario')}${campo('cliente.tel', 'Teléfono del cliente', 'tel')}${campo('cliente.email', 'Correo del cliente', 'email')}${campo('cliente.dir', 'Dirección del cliente', '', 'ancho')}${campo('nog', 'NOG de Guatecompras')}${campo('orden', 'Contrato u orden')}${campo('reviso', 'Revisado por')}${campo('aprobo', 'Aprobado por')}${campo('titulo', 'Título del informe', '', 'ancho')}${campo('numero', 'Número')}${campo('version', 'Versión')}${campo('fecha', 'Fecha del informe', 'date')}<label>Clasificación<select data-k="clasif">${opc(CLASIF, R.clasif)}</select></label></div></details>`,
    texto: s => `<div class="caja"><textarea data-k="${s.id}" rows="8" aria-label="${s.t}">${esc(R[s.id])}</textarea>${s.id === 'resumen' ? '<button class="btn" data-a="redactar">Escribirlo ahora para editarlo</button>' : ''}</div>`,
    normas: () => `<div class="caja checks">${[...new Set([...NORMAS, ...R.normas])].map(n => `<label><input type="checkbox" data-norma="${esc(n)}" ${R.normas.includes(n) ? 'checked' : ''}>${esc(n)}</label>`).join('')}<div class="agrega"><input id="otraNorma" placeholder="Otra norma o especificación" aria-label="Otra norma"><button class="btn" data-a="norma">Agregar</button></div></div>`,
    tabla: s => s.areas ? panelAreas(s) : `${s.id === 'equipos' && !INFORME.filas(R, 'equipos').length ? guia() : ''}${s.gen ? `<details class="caja" ${R[s.id].length ? '' : 'open'}><summary>Crear varios a la vez</summary><div class="campos gen">${s.id === 'patch' ? `<label>Uso<select id="gServ">${opc(s.cols.find(c => c.k === 'serv').op, 'Datos')}</select></label>` : ''}<label>Prefijo<input id="gPre" value="${s.gen.pre}"></label><label>Desde<input id="gDe" type="number" min="0" value="${R[s.id].length + 1}"></label><label>Cantidad<input id="gN" type="number" min="1" max="500" value="${s.gen.n}"></label><label>${s.cols.find(c => c.k === s.gen.sel).l}<select id="gSel">${opc(s.cols.find(c => c.k === s.gen.sel).op, s.gen.val)}</select></label><label>${s.gen.panL}<input id="gPan" placeholder="${s.gen.panP}"></label><label>${s.id === 'patch' ? 'Va hacia' : 'Ubicación'}<input id="gUbi" ${s.id === 'patch' ? 'placeholder="Si todos van al mismo lugar"' : ''}></label>${s.id === 'patch' ? `<label>Salen de<select id="gCon"><option value="">Elegir después</option>${destinos('patch').map(([n, d]) => `<option value="${esc(n)}">${esc(n)}${d ? ' · ' + esc(d) : ''}</option>`).join('')}</select></label>` : ''}</div><button class="btn pri" data-a="generar">Crear ${s.fila}s</button></details>` : ''}
      <div class="caja t"><div class="tabla"><table><thead><tr>${FOTO[s.id] ? '<th>Foto</th>' : ''}${s.id === 'equipos' ? '<th>Ícono</th>' : ''}${visibles(s).map(c => `<th style="min-width:${c.k === 'res' || c.k === 'estado' ? 122 : MAPA.ORIGEN[s.id]?.con === c.k ? (s.id === 'equipos' ? 140 : 190) : s.id === 'patch' && c.k === 'serv' ? 116 : s.id === 'patch' && c.k === 'panel' ? 104 : /^pto/.test(c.k) ? 74 : Math.max(90, c.w * 7)}px">${c.l}</th>`).join('')}<th><span class="oculto">Quitar</span></th></tr></thead><tbody>${R[s.id].map((f, i) => `<tr>${FOTO[s.id] ? `<td class="f" data-fc="${i}">${celdaFoto(s, i)}</td>` : ''}${s.id === 'equipos' ? `<td class="ic" data-ic="${i}">${celdaIcono(i)}</td>` : ''}${visibles(s).map(c => `<td data-l="${c.l}">${MAPA.ORIGEN[s.id]?.con === c.k ? celdaCon(s.id, i) : c.calc ? `<output data-c="${i}.${c.k}">${INFORME.fmt(c.calc(f)) || '—'}</output>` : c.ta ? `<textarea rows="2" data-t="${i}.${c.k}" aria-label="${c.l}, fila ${i + 1}" placeholder="Marca, modelo, qué incluye…">${esc(f[c.k])}</textarea>` : c.op ? `<select data-t="${i}.${c.k}" aria-label="${c.l}, fila ${i + 1}">${opc(c.op, f[c.k])}</select>` : `<input data-t="${i}.${c.k}" aria-label="${c.l}, fila ${i + 1}" ${c.num ? 'inputmode="decimal"' : ''} ${c.k === 'fecha' ? 'type="date"' : ''} ${c.k === 'pto' ? 'placeholder="Ej. 5"' : c.k === 'ptoe' ? 'placeholder="Ej. 24"' : c.k === 'ip' ? 'placeholder="Opcional"' : c.k === 'ptod' ? 'placeholder="Ej. LAN"' : s.id === 'patch' && c.k === 'panel' ? 'list="lPan" placeholder="Opcional"' : c.k === 'etq' ? 'placeholder="Ej. C-05"' : s.id === 'patch' && c.k === 'ubi' ? 'list="lUbi" placeholder="Oficina o equipo"' : ''} value="${esc(f[c.k])}">`}</td>`).join('')}<td class="x"><button class="quitar" data-a="quitar" data-v="${i}" aria-label="Quitar fila ${i + 1}">✕</button></td></tr>`).join('')}</tbody></table>${R[s.id].length ? '' : `<p class="vacio">Sin registros.</p>`}</div>${s.id === 'inversion' ? `<label class="corto">Los montos son con<select data-k="iva">${opc(IVA, R.iva)}</select></label>` : ''}${s.id === 'equipos' ? '<button class="btn pri" data-a="masEquipo">Agregar equipo</button> <button class="btn" data-a="fila">Fila en blanco</button>' : `<button class="btn ${['patch', 'pres'].includes(s.id) ? 'pri' : ''}" data-a="fila">Agregar ${s.fila}</button>${s.id === 'patch' ? ' <button class="btn" data-a="masEquipo">Agregar switch, NVR u otro equipo</button> <button class="btn" data-a="masCaso">No se pudo identificar un punto</button>' : ''}`}${visibles(s).length < s.cols.length ? ' <button class="enlace" data-a="masCols">' + (s.id === 'patch' ? 'Agregar IP u observación' : 'Mostrar más columnas') + '</button>' : ''}${s.prueba && s.id !== 'fibra' && INFORME.filas(R, s.id).filter(f => f.res === 'Pendiente').length > 1 ? ' <button class="enlace" data-a="todosPasa">Marcar pendientes como «Pasa»</button>' : ''}${s.id === 'patch' ? `${R.patch.filter(f => f.estado === 'Identificado').length > 1 ? ' <button class="enlace" data-a="todosEtiqueta">Marcar identificados como «Etiquetado»</button>' : ''}${dePuntos().length ? ` <button class="enlace" data-a="traerPuntos">Traer ${dePuntos().length} de Puntos de red</button>` : ''}` : ''}${FOTO[s.id] ? '<p class="nota" id="confoto"></p>' : ''}<p class="nota">También puedes pegar celdas copiadas de Excel.</p></div>${s.id === 'pres' ? pieSumas() : ''}${MAPA.ORIGEN[s.id] ? '<div id="vivo"></div>' : ''}${s.id === 'patch' ? `<datalist id="lUbi">${[...new Set([...R.equipos.map(x => x.n.trim()), ...R.patch.map(x => x.ubi.trim())].filter(Boolean))].map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist><datalist id="lPan">${[...new Set(R.patch.map(x => x.panel.trim()).filter(Boolean))].map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist><div id="paneles"></div>` : ''}`,
    configs: () => `<div class="caja"><label class="chk"><input type="checkbox" data-claves ${R.ocultarClaves ? 'checked' : ''}>Ocultar contraseñas en el informe</label><p class="nota">Reconoce los formatos más comunes (MikroTik, Cisco y similares). Revisa siempre la vista previa. El texto original sí se conserva en tu copia.</p></div>` + R.configs.map((c, i) => `<div class="caja"><div class="campos"><label>Equipo o tema<input data-o="configs.${i}.t" value="${esc(c.t)}" placeholder="Router principal: firewall"></label><label>Explicación para el cliente<input data-o="configs.${i}.nota" value="${esc(c.nota)}"></label><label class="ancho">Configuración<textarea class="mono" spellcheck="false" rows="9" data-o="configs.${i}.texto">${esc(c.texto)}</textarea></label></div><button class="btn s rojo" data-a="quitarO" data-v="configs.${i}">Quitar</button></div>`).join('') + '<button class="btn pri" data-a="masO" data-v="configs">Agregar configuración</button>',
    hallazgos: () => R.hallazgos.map((h, i) => `<div class="caja"><div class="campos"><label>Prioridad<select data-o="hallazgos.${i}.sev">${opc(SEV, h.sev)}</select></label><label>Hallazgo<input data-o="hallazgos.${i}.t" value="${esc(h.t)}"></label><label class="ancho">Descripción<textarea rows="3" data-o="hallazgos.${i}.d">${esc(h.d)}</textarea></label><label class="ancho">Acción recomendada<textarea rows="2" data-o="hallazgos.${i}.rec">${esc(h.rec)}</textarea></label></div><button class="btn s rojo" data-a="quitarO" data-v="hallazgos.${i}">Quitar</button></div>`).join('') + '<button class="btn pri" data-a="masO" data-v="hallazgos">Agregar hallazgo</button>',
    fotos: () => `<div class="caja"><label class="btn pri">Agregar fotos<input type="file" id="fotos" accept="image/*" multiple class="oculto"></label><p class="nota">Las fotos que tomes en cada punto, cámara o equipo aparecen aquí solas. Toca una para verla o editarla.</p></div>${INFORME.galeria(R).map(g => `<div class="caja">${g.t ? `<h3>${esc(g.t)}</h3>` : ''}<div class="album">${g.l.map(({ f, n, et }) => { const i = R.fotos.indexOf(f); return `<div><button data-a="verFoto" data-v="${i}" aria-label="Ver foto ${n || i + 1}"><img data-mini="${i}" alt=""></button>${et ? `<b>${esc(et)}</b>` : ''}<input data-o="fotos.${i}.pie" value="${esc(f.pie)}" placeholder="${et ? 'Comentario (opcional)' : 'Descripción'}" aria-label="Descripción de la foto ${n || i + 1}"></div>`; }).join('')}</div></div>`).join('')}`,
    firmas: () => `<div class="caja"><div class="campos">${campo('fechaEntrega', INFORME.esPre(R) ? 'Fecha de aceptación' : 'Fecha de entrega', 'date')}<label class="ancho">Observaciones${INFORME.esPre(R) ? '' : ' de la entrega'}<textarea rows="3" data-k="obsEntrega">${esc(R.obsEntrega)}</textarea></label></div></div><div class="dos">${[['tecnico', INFORME.esPre(R) ? 'Quien presenta' : 'Quien entrega'], ['cliente', INFORME.esPre(R) ? 'Quien acepta' : 'Quien recibe'], ['visto', 'Visto bueno (opcional)']].map(([k, t]) => `<div class="caja"><h3>${t}</h3><div class="campos">${campo(`firmas.${k}.nombre`, 'Nombre')}${campo(`firmas.${k}.cargo`, 'Cargo')}</div><canvas class="firma" data-f="${k}" width="800" height="300" aria-label="Espacio para firmar: ${t}"></canvas><button class="btn s" data-a="borraFirma" data-v="${k}">Borrar firma</button></div>`).join('')}</div><p class="nota">Firma con el dedo o el ratón. Si lo dejas en blanco, queda la línea para firmar en papel. El visto bueno solo aparece si escribes un nombre o firmas.</p>`
  };
  /* ---- Guía: router, switch principal, NVR y telefonía en un solo paso ---- */
  const guia = () => { const c = (id, l, ph) => `<label>${l}<input id="${id}" placeholder="${ph}"></label>`; return `<div class="caja guia"><h3>Armar la red</h3><p class="nota">Llena lo que sepas; lo demás lo completas después.</p>
      <fieldset><legend>1. Router del proveedor</legend><div class="campos tres"><label>Proveedor<select id="wPro">${opc(['Tigo', 'Claro', 'Otro'], 'Tigo')}</select></label>${c('wRp', 'Sale del puerto', 'Ej. LAN 1')}${c('wRe', 'Etiqueta del cable', 'Ej. WAN-01')}${c('wRi', 'IP (opcional)', 'Ej. 192.168.1.1')}</div></fieldset>
      <fieldset><legend>2. Switch principal</legend><div class="campos tres">${c('wSm', 'Marca y modelo', 'Ej. Ubiquiti USW-24')}${c('wSp', 'La WAN llega al puerto', 'Ej. 24')}${c('wSi', 'IP (opcional)', 'Ej. 192.168.1.2')}</div></fieldset>
      ${[['wN', '3. NVR de cámaras', 'Hay NVR', 'NVR'], ['wT', '4. Telefonía', 'Hay servidor de telefonía', 'servidor']].map(([k, t, l, q]) => `<fieldset><legend>${t}</legend><label class="chk"><input type="checkbox" id="${k}">${l}</label><div class="campos tres">${c(k + 's', 'Sale del puerto del switch', 'Ej. 23')}${c(k + 'p', `Llega al puerto del ${q}`, 'Ej. LAN 1')}${c(k + 'e', 'Etiqueta del cable', 'Ej. C-23')}${c(k + 'i', 'IP (opcional)', 'Ej. 192.168.1.10')}</div></fieldset>`).join('')}
      <button class="btn pri" data-a="armarRed">Dibujar la red</button></div>`; };
  /* ---- Ordenamiento: una tarjeta por área con fotos de antes y después ---- */
  const areaT = i => R[sec][i].area.trim() || (sec === 'rack' ? 'área ' : 'caso ') + (i + 1);
  function fotosArea(i) {
    const l = fotosDe(sec, R[sec][i]), tira = (k, t, q) => `<div class="tira"><b>${t}</b><div>${q.map(f => `<button class="mini" data-a="verArea" data-v="${i}.${l.indexOf(f)}" aria-label="Ver foto, ${esc(t)}, ${esc(areaT(i))}"><img data-mini="${R.fotos.indexOf(f)}" alt=""></button>`).join('')}${k ? `<label class="tomar" title="Agregar foto">${CAM}<input type="file" accept="image/*" multiple class="oculto" data-foto="${i}" data-fase="${k}" aria-label="Agregar foto, ${t}, ${esc(areaT(i))}"></label>` : ''}</div></div>`;
    if (sec === 'sinid') return tira('General', 'Fotos', l);
    const o = l.filter(f => !['Antes', 'Después'].includes(f.fase)); return tira('Antes', 'Antes', l.filter(f => f.fase === 'Antes')) + tira('Después', 'Después', l.filter(f => f.fase === 'Después')) + (o.length ? tira('', 'Otras', o) : '');
  }
  const panelCasos = s => R.sinid.map((f, i) => { const inp = (k, l, x) => `<label>${l}<input data-t="${i}.${k}" value="${esc(f[k])}" ${x}></label>`; return `<div class="caja area-e"><div class="campos">${inp('area', 'Lugar', 'placeholder="Ej. Segundo nivel, Contabilidad"')}<label>Motivo<select data-t="${i}.mot">${opc(s.cols.find(c => c.k === 'mot').op, f.mot)}</select></label><div class="campos tres ancho">${inp('cab', 'Etiqueta del cable', 'list="lCab" placeholder="Ej. D-05"')}${inp('tot', 'Puntos que salen de ese cable', 'inputmode="numeric" placeholder="Ej. 3"')}${inp('ide', 'Puntos identificados', 'inputmode="numeric" placeholder="Ej. 1"')}</div><div class="tiras una ancho" data-far="${i}">${fotosArea(i)}</div><label class="ancho">Explicación<textarea rows="3" data-t="${i}.obs" placeholder="Por qué quedó así y por qué no se identificaron los demás">${esc(f.obs)}</textarea></label></div><button class="btn s rojo" data-a="quitar" data-v="${i}">Quitar caso</button></div>`; }).join('') +
    `<datalist id="lCab">${[...new Set(R.patch.map(x => x.id.trim()).filter(Boolean))].map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist><button class="btn pri" data-a="masCaso">Agregar punto sin identificar</button><p></p>`;
  const panelAreas = s => s.id === 'sinid' ? panelCasos(s) : R.rack.map((f, i) => { const c = k => s.cols.find(x => x.k === k); return `<div class="caja area-e"><div class="campos"><label>Área<input data-t="${i}.area" value="${esc(f.area)}" placeholder="Ej. Rack del segundo nivel"></label><label>Trabajo<select data-t="${i}.trab">${opc(c('trab').op, f.trab)}</select></label><div class="tiras ancho" data-far="${i}">${fotosArea(i)}</div><label>Qué se hizo<textarea rows="2" data-t="${i}.obs" placeholder="Opcional">${esc(f.obs)}</textarea></label><label>Estado<select data-t="${i}.estado">${opc(c('estado').op, f.estado)}</select></label></div><button class="btn s rojo" data-a="quitar" data-v="${i}">Quitar área</button></div>`; }).join('') +
    `<div class="caja"><h3>Agregar área</h3><div class="acc">${s.rapidas.map(([a, t]) => `<button class="btn" data-a="masArea" data-v="${esc(a)}|${esc(t)}">${esc(a)}</button>`).join('')}<button class="btn" data-a="masArea" data-v="|">Otra área</button></div></div>`;
  /* Puntos de red con etiqueta que todavía no están en el patch panel. */
  function dePuntos() { const ya = new Set(R.patch.map(f => f.id.trim().toLowerCase()).filter(Boolean)); return R.puntos.filter(p => p.id.trim() && !ya.has(p.id.trim().toLowerCase())); }
  function pintarSec() {
    const s = def(sec), p = $('#panel'); if (!s || !p) return;
    if (s.tipo === 'mapas' || MAPA.ORIGEN[sec]) autoMapa(s.tipo === 'mapas');
    p.innerHTML = `<div data-obs="${s.id}">${COMPARTIR.deSec(R.id, s.id)}</div>${s.ayuda ? `<p class="nota">${s.ayuda}</p>` : ''}${PANEL[s.tipo](s)}<button class="enlace quitar-sec" data-a="quitarSec">Quitar este apartado del ${INFORME.palabras(R).doc}</button>`;
    contar();
    minis(); conFoto(); pintarVivo();
    if (s.tipo === 'mapas') pintarMapa();
    if (s.tipo === 'firmas') document.querySelectorAll('.firma').forEach(firmar);
  }
  function pintarPaneles() { const e = $('#paneles'); if (e) { const h = INFORME.paneles(R); if (e.anterior !== h) e.innerHTML = e.anterior = h; } }
  function contar() { pintarPaneles(); const q = $('#sumas'); if (q) { const h = sumasHtml(); if (q.anterior !== h) q.innerHTML = q.anterior = h; } const c = sec && $(`[data-cuenta="${sec}"]`); if (c) { c.textContent = cuenta(def(sec)); c.className = lleno(c.textContent); } }

  function pintarVista() {
    pant++; modo = 'ver'; barraEditor();
    const em = ALMACEN.empresa(), p = INFORME.revisar(R), fin = R.estado === 'Final';
    vista.innerHTML = `<div class="obs-t" data-obs="todo">${COMPARTIR.resumen(R)}</div><div class="revision ${p.length ? '' : 'ok'}"><h1>${p.length ? 'Revisa esto antes de entregar' : 'Todo listo para entregar'}</h1>${p.length ? '<ul>' + p.map(x => `<li><button data-a="sec" data-v="${x[0]}">${esc(x[1])}</button></li>`).join('') + '</ul>' : ''}<div class="acc">${fin ? '<button class="btn pri" data-a="pdf">Descargar PDF</button><button class="btn" data-a="borrador">Volver a borrador</button>' : '<button class="btn pri" data-a="entregar">Descargar PDF final</button><button class="btn" data-a="pdf">Descargar borrador</button>'}<button class="btn" data-a="compartir">Compartir vista previa</button></div><p class="nota">En la ventana que se abre, elige «Guardar como PDF».</p></div><div class="hojas">${INFORME.html(R, em)}</div>`;
    let st = $('#pagina'); if (!st) { st = document.createElement('style'); st.id = 'pagina'; document.head.append(st); }
    st.textContent = INFORME.cssPagina(R, em);
    escalar();
  }
  function escalar() { const i = $('.hojas .informe'); if (i) { i.style.zoom = 1; if (innerWidth > 820) i.style.zoom = Math.min(1, $('.hojas').clientWidth / i.offsetWidth); } }
  addEventListener('resize', escalar);
  addEventListener('beforeprint', () => { const i = $('.informe'); if (i) i.style.zoom = 1; });
  addEventListener('afterprint', () => { escalar(); document.title = TIT; });

  /* ---------- Firma y fotos ---------- */
  function firmar(cv) {
    const f = R.firmas[cv.dataset.f], g = cv.getContext('2d'); let on = false, trazo = false;
    if (f.img) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0); im.src = f.img; }
    g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#14233a';
    const p = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
    cv.onpointerdown = e => { on = true; trazo = false; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...p(e)); };
    cv.onpointermove = e => { if (on) { g.lineTo(...p(e)); g.stroke(); trazo = true; } };
    cv.onpointerup = cv.onpointercancel = () => { if (on && trazo) { f.img = cv.toDataURL('image/png'); delete f.linea; cambio(); } on = false; };
  }
  async function reducir(file) {
    const u = URL.createObjectURL(file);
    try {
      const im = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u; });
      const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', .75);
    } finally { URL.revokeObjectURL(u); }
  }

  /* ---------- Foto por fila y álbum ---------- */
  const CAM = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5h4L8.5 5h7L17 7.5h4V19H3z"/><circle cx="12" cy="13" r="3.6"/></svg>';
  let ver = { l: [], p: 0, fila: null, s: '' };
  const clave = f => f._k || (f._k = uid());
  const fotosDe = (s, f) => f?._k ? R.fotos.filter(x => x.ref === s + '.' + f._k) : [];
  function celdaFoto(s, i) {
    const l = fotosDe(s.id, R[s.id][i]);
    return l.length ? `<button class="mini" data-a="verFila" data-v="${i}" aria-label="Ver ${l.length} foto(s), fila ${i + 1}"><img data-mini="${R.fotos.indexOf(l[0])}" alt="">${l.length > 1 ? `<i>${l.length}</i>` : ''}</button>`
      : `<label class="tomar" title="Agregar foto">${CAM}<span>Agregar foto</span><input type="file" accept="image/*" multiple class="oculto" data-foto="${i}" aria-label="Agregar foto, fila ${i + 1}"></label>`;
  }
  /* Miniaturas en memoria: evitan decodificar cada foto completa en las listas. */
  const chicas = new WeakMap(); let turno = 0;
  async function minis() {
    const t = ++turno, pend = [];
    document.querySelectorAll('img[data-mini]:not([src])').forEach(e => { const f = R.fotos[e.dataset.mini]; if (chicas.has(f)) e.src = chicas.get(f); else if (f) pend.push([e, f]); });
    for (const [e, f] of pend) {
      if (t !== turno) return;
      try {
        const im = new Image(); im.src = f.src; await im.decode();
        const k = Math.min(1, 360 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); chicas.set(f, c.toDataURL('image/jpeg', .7));
      } catch (x) { chicas.set(f, f.src); }
      e.src = chicas.get(f);
    }
  }
  function conFoto() { const e = $('#confoto'); if (!e) return; const l = INFORME.filas(R, sec), n = l.filter(f => fotosDe(sec, f).length).length; e.textContent = l.length ? `${n} de ${l.length} con foto. ${sec === 'pres' ? 'La primera foto sale junto al precio; las demás, al final.' : 'Las fotos pasan solas al registro fotográfico.'}` : ''; }
  function celdasFoto() { const s = def(sec); if (!s || !FOTO[sec]) return; document.querySelectorAll('[data-far]').forEach(e => { e.innerHTML = fotosArea(+e.dataset.far); }); document.querySelectorAll('[data-fc]').forEach(e => { e.innerHTML = celdaFoto(s, +e.dataset.fc); }); minis(); conFoto(); }
  async function agregarFotos(files, fila, fase = 'General') {
    if (!files.length) return;
    const r = R, s = sec, ref = fila ? s + '.' + clave(fila) : ''; let mal = 0, n = 0;
    for (const f of files) {
      aviso(files.length > 1 ? `Agregando foto ${n + mal + 1} de ${files.length}…` : 'Agregando foto…');
      try { r.fotos.push({ src: await reducir(f), pie: '', fase, ref }); n++; } catch (x) { mal++; }
    }
    if (n && !def(s)?.areas && !r.sec.includes('fotos')) r.sec.push('fotos');
    if (R !== r) { r.mod = Date.now(); await ALMACEN.guardar(r); NUBE.pronto(); return; }
    if (n) cambio();
    if ($('#foto')?.open && ver.fila === fila && fila) { ver.l = fotosDe(ver.s, fila); ver.p = ver.l.length - 1; pintarFoto(); }
    else if (modo === 'editar') { if (sec === 'fotos') pintarSec(); else celdasFoto(); }
    aviso(mal ? `${mal} archivo(s) no se pudieron leer. Usa JPG o PNG.` : n > 1 ? n + ' fotos agregadas' : 'Foto agregada', mal);
  }
  function abrirFoto(l, p, fila) {
    let d = $('#foto');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'foto'; d.setAttribute('aria-label', 'Foto'); document.body.append(d);
      d.addEventListener('close', () => { d.innerHTML = ''; if (R && modo === 'editar') { if (sec === 'fotos') pintarSec(); else celdasFoto(); } });
      d.addEventListener('click', e => { if (e.target === d) d.close(); });
    }
    ver = { l, p, fila, s: sec }; pintarFoto(); if (!d.open) d.showModal();
  }
  function pintarFoto() {
    const d = $('#foto'), f = ver.l[ver.p]; if (!f) return d.close();
    const i = R.fotos.indexOf(f), n = ver.l.length;
    const op = SECCIONES.filter(s => FOTO[s.id] && (R.sec.includes(s.id) || f.ref.startsWith(s.id + '.')) && R[s.id].length).map(s => `<optgroup label="${s.t}">${R[s.id].map((x, j) => `<option value="${s.id}#${j}" ${x._k && f.ref === s.id + '.' + x._k ? 'selected' : ''}>${esc(INFORME.etiqueta(s.id, x))}</option>`).join('')}</optgroup>`).join('');
    d.innerHTML = `<div class="f-cab"><b>Foto ${ver.p + 1} de ${n}</b><button class="btn s" data-a="cerrarFoto">Listo</button></div>
      <div class="f-img"><img src="${esc(f.src)}" alt="">${n > 1 ? `<button data-a="otra" data-v="-1" aria-label="Foto anterior" ${ver.p ? '' : 'disabled'}>‹</button><button data-a="otra" data-v="1" aria-label="Foto siguiente" ${ver.p < n - 1 ? '' : 'disabled'}>›</button>` : ''}</div>
      <div class="f-pie"><div class="campos"><label>Descripción<input data-o="fotos.${i}.pie" value="${esc(f.pie)}" placeholder="Opcional"></label><label>Momento<select data-o="fotos.${i}.fase">${opc(FASES, f.fase)}</select></label>${op ? `<label class="ancho">Corresponde a<select id="refFoto"><option value="">Foto general del trabajo</option>${op}</select></label>` : ''}</div>
      <div class="acc">${ver.fila ? '<label class="btn">Agregar otra<input type="file" id="otraFoto" accept="image/*" multiple class="oculto"></label>' : ''}${!f.ref && ver.p && !ver.l[ver.p - 1].ref ? '<button class="btn" data-a="sube">Mover antes</button>' : ''}<button class="btn rojo" data-a="quitarFoto">Quitar foto</button></div></div>`;
  }
  const ACC_FOTOS = () => ({
    verFila(i) { const f = R[sec][+i]; abrirFoto(fotosDe(sec, f), 0, f); },
    verArea(v) { const [i, p] = v.split('.').map(Number), f = R[sec][i]; abrirFoto(fotosDe(sec, f), p, f); },
    verFoto(i) { const l = INFORME.galeria(R).flatMap(g => g.l.map(x => x.f)); abrirFoto(l, l.indexOf(R.fotos[+i]), null); },
    otra(n) { ver.p = Math.min(ver.l.length - 1, Math.max(0, ver.p + +n)); pintarFoto(); },
    cerrarFoto() { $('#foto').close(); },
    sube() { const a = ver.l[ver.p - 1], b = ver.l[ver.p], i = R.fotos.indexOf(a), j = R.fotos.indexOf(b); R.fotos[i] = b; R.fotos[j] = a; ver.l[ver.p - 1] = b; ver.l[ver.p] = a; ver.p--; cambio(); pintarFoto(); },
    quitarFoto() { if (!confirm('¿Quitar esta foto del informe?')) return; const f = ver.l[ver.p]; R.fotos.splice(R.fotos.indexOf(f), 1); ver.l.splice(ver.p, 1); ver.p = Math.max(0, Math.min(ver.p, ver.l.length - 1)); cambio(); pintarFoto(); }
  });

  /* ---------- Mapa automático e íconos ---------- */
  let previo = '', elegir = { fn: null, varios: false };
  const mapaVacio = () => ({ t: '', nota: '', ancha: false, auto: false, mano: false, oc: [], fondo: null, nodos: [], enlaces: [] });
  const filaDe = n => { const [s, k] = (n?.k || '').split('.'); return k ? R[s]?.find(f => f._k === k) : null; };
  /* crear: solo cuando la persona está agregando equipos; abrir un informe viejo no le añade nada. */
  function autoMapa(crear) {
    let m = R.mapas.find(x => x.auto);
    if (!m) {
      if (!crear || !R.autoMapa || R.mapas.length || !MAPA.elementos(R, clave).length) return;
      m = { ...mapaVacio(), auto: true }; R.mapas.push(m); if (!R.sec.includes('mapas')) R.sec.push('mapas');
    }
    if (MAPA.sincronizar(m, R, uid, clave)) cambio();
  }
  const avisoSug = m => { const n = m.enlaces.filter(e => e.sug).length; return n ? `<div class="caja aviso-off">${n > 1 ? `Hay ${n} conexiones sugeridas` : 'Hay 1 conexión sugerida'} según el tipo de equipo. Revisa que coincidan con la instalación. <button class="btn s" data-a="confirmar">Están correctas</button></div>` : ''; };
  function pintarVivo() {
    const c = $('#vivo'); if (!c) return;
    const m = R.mapas.find(x => x.auto);
    c.innerHTML = m?.nodos.length ? `<div class="caja"><div class="fila-m"><h3>Mapa de red</h3><button class="btn s" data-a="verMapa">Editar mapa</button></div>${avisoSug(m)}<div class="vivo">${MAPA.svg(m)}</div>${MAPA.leyenda(m)}</div>`
      : !m && MAPA.elementos(R, clave).length ? '<div class="caja"><button class="btn" data-a="mapaEquipos">Dibujar el mapa con estos equipos</button></div>' : '';
  }
  /* ---- «Conectado a»: selector con los equipos del informe ---- */
  const INTERNET = MAPA.TIPOS.internet[0];
  function destinos(s, i) {
    const f = i === undefined ? null : R[s][i], o = MAPA.ORIGEN[s], yo = f && s !== 'patch' ? f[o.n].trim().toLowerCase() : '', l = new Map(), pon = (n, d) => { n = String(n || '').trim(); const k = n.toLowerCase(); if (n && k !== yo && !l.has(k)) l.set(k, [n, d]); };
    if (s === 'strings') R.inversores.forEach(x => pon(x.id, x.mod));
    const E = R.equipos.filter(x => x !== f).map(x => [x.n.trim() || x.tipo.trim(), x.n.trim() ? x.tipo.trim() : '', MAPA.tipoDe(x)]); if (s === 'camaras') E.sort((a, b) => (b[2] === 'nvr') - (a[2] === 'nvr')); if (s === 'patch') { const w = x => /switch|nucleo/.test(x[2]); E.sort((a, b) => w(b) - w(a)); }
    E.forEach(x => pon(x[0], x[1]));
    R.mapas.filter(m => m.auto).forEach(m => m.nodos.filter(n => !n.k || /^(grabador|externo)#/.test(n.k)).forEach(n => pon(nombre(n), '')));
    if (s === 'equipos') [INTERNET, 'Internet Tigo', 'Internet Claro'].forEach(x => pon(x, ''));
    return [...l.values()];
  }
  /* Separa «NVR1 / 3» en equipo y puerto, sin partir los nombres que llevan barra. */
  function partirCon(s, i) {
    const v = R[s][i][MAPA.ORIGEN[s].con].trim(); if (s === 'equipos' || destinos(s, i).some(d => d[0].toLowerCase() === v.toLowerCase())) return [v, ''];
    const [a, ...b] = v.split('/'); return [a.trim(), b.join('/').trim()];
  }
  function opcCon(s, i, v) {
    const l = destinos(s, i); if (v && !l.some(d => d[0].toLowerCase() === v.toLowerCase())) l.push([v, '']);
    return `<option value="">${l.length ? 'Elegir…' : 'Sin equipos aún'}</option>${l.map(([n, d]) => `<option value="${esc(n)}" ${n.toLowerCase() === (v || '').toLowerCase() ? 'selected' : ''}>${esc(n)}${d ? ' · ' + esc(d) : ''}</option>`).join('')}<option value="__otro">Otro, escribir nombre…</option>`;
  }
  const BOCA = { camaras: 'Canal', strings: 'MPPT', patch: 'Puerto' };
  function celdaCon(s, i) {
    const [v, p] = partirCon(s, i), sel = `<select data-cb="${i}" aria-label="Conectado a, fila ${i + 1}">${opcCon(s, i, v)}</select>`;
    return s === 'equipos' ? sel : `<div class="conp">${sel}<input data-cp="${i}" value="${esc(p)}" placeholder="${BOCA[s]}" aria-label="${BOCA[s]}, fila ${i + 1}"></div>`;
  }
  const refrescarCon = menos => document.querySelectorAll('select[data-cb]').forEach(e => { const i = +e.dataset.cb; if (e !== menos && R[sec][i]) e.innerHTML = opcCon(sec, i, partirCon(sec, i)[0]); });
  function cambiarCon(t) {
    const i = +(t.dataset.cb ?? t.dataset.cp), o = MAPA.ORIGEN[sec], [a, b] = partirCon(sec, i);
    if (t.value === '__otro' && t.dataset.cb) {
      const x = document.createElement('input'); x.dataset.cb = i; x.placeholder = 'Nombre del equipo'; x.setAttribute('aria-label', `Conectado a, fila ${i + 1}`); t.replaceWith(x); x.focus(); return;
    }
    const n = t.dataset.cb !== undefined ? [t.value.trim(), b] : [a, t.value.trim()];
    R[sec][i][o.con] = n.filter(Boolean).join(' / '); autoMapa(true); cambio();
    alSoltar(() => { if (!MAPA.ORIGEN[sec]) return; if (t.tagName === 'INPUT' && t.dataset.cb && t.isConnected) { const c = t.closest('td'); c.innerHTML = celdaCon(sec, i); } refrescarCon(document.activeElement); pintarVivo(); });
  }
  function celdaIcono(i) { const t = MAPA.tipoDe(R.equipos[i]); return `<button class="ico" data-a="icono" data-v="${i}" title="${MAPA.TIPOS[t][0]}" aria-label="${MAPA.TIPOS[t][0]} Cambiar ícono, fila ${i + 1}">${MAPA.icono(t)}<span>${MAPA.TIPOS[t][0]}</span> <u>Cambiar ícono</u></button>`; }
  function ponerIcono(f, id) { const a = MAPA.TIPOS[MAPA.tipoDe(f)][0]; if (!f.tipo.trim() || f.tipo === a) f.tipo = MAPA.TIPOS[id][0]; f._i = id; }
  /* Al cambiar el nombre de un equipo, lo que estaba conectado a él lo sigue. */
  function renombrar(a, b) {
    a = a.trim(); b = b.trim(); if (!a || !b || a === b) return;
    if (R.equipos.some(f => f.n.trim() === a)) return;
    Object.entries(MAPA.ORIGEN).forEach(([s, o]) => { if (o.con) R[s].forEach(f => { if (s === 'patch' && f.panel.trim().toLowerCase() === a.toLowerCase()) f.panel = b; if (s === 'patch' && f.ubi.trim().toLowerCase() === a.toLowerCase()) f.ubi = b; if (f[o.con].trim().toLowerCase() === a.toLowerCase()) { f[o.con] = b; return; } const [p, ...q] = f[o.con].split('/'); if (p.trim().toLowerCase() === a.toLowerCase()) f[o.con] = [b, ...q.map(x => x.trim())].join(' / '); }); });
  }
  /* Redibujar mientras se presiona movería la pantalla y se perdería ese clic: se espera a que termine. */
  let abajo = false, luego = null;
  const alSoltar = fn => { if (abajo) luego = fn; else fn(); };
  ['pointerdown', 'mousedown'].forEach(x => document.addEventListener(x, () => { abajo = true; }, true));
  ['pointerup', 'mouseup', 'pointercancel'].forEach(x => document.addEventListener(x, () => { abajo = false; if (luego) setTimeout(() => { const f = luego; luego = null; f?.(); }, 30); }, true));
  function trasCelda(t) {
    const [i, k] = t.dataset.t.split('.'), o = MAPA.ORIGEN[sec];
    if (k === o.n && sec !== 'patch') { renombrar(previo, t.value); }
    if (sec === 'patch' && k === 'ubi' && t.value.trim() && R.patch[i].estado === 'Por identificar') { R.patch[i].estado = 'Identificado'; const e = $(`[data-t="${i}.estado"]`); if (e) e.value = 'Identificado'; }
    previo = t.value; autoMapa(true); cambio(); if (k === o.n || k === 'tipo') refrescarCon();
    alSoltar(() => { if (sec !== 'equipos' && !MAPA.ORIGEN[sec]) return; pintarVivo(); const c = $(`[data-ic="${i}"]`); if (c && R?.equipos[i]) c.innerHTML = celdaIcono(+i); });
  }
  /* El puerto escrito en el mapa se anota también en la fila del equipo. */
  function trasPuerto(t) {
    const [, a, , k] = t.dataset.o.split('.'), m = R.mapas[a], e = m.enlaces[k], f = e?.au?.startsWith('equipos.') && filaDe({ k: e.au });
    if (!f || !f.con.trim()) return; const [p, ...q] = t.value.split('·').map(x => x.trim()), et = q.join(' · '), num = x => (x || '').trim().replace(/\s*\(WAN\)$/i, '').replace(/^puerto\s+(\d+)$/i, '$1'); if (!q.length && f.etq && p === f.etq) f.pto = f.ptoe = ''; else { const [sa, ll] = p.split(/→|->/); f.pto = num(sa); f.ptoe = num(ll); f.etq = et; } e.pt = true; autoMapa(); cambio(); dibujar();
  }
  function trasNodo(t) {
    const [, a, , i, k] = t.dataset.o.split('.'), n = R.mapas[a].nodos[i];
    const f = filaDe(n), c = f && MAPA.ORIGEN[n.k.split('.')[0]][k];
    if (c) f[c] = t.value;
    if (k === 'n') renombrar(previo, t.value);
    /* La ficha no se repinta: se perdería el campo al que la persona acaba de pasar. */
    previo = t.value; autoMapa(); cambio(); dibujar(); if (k === 'n') $('#ficha-nodo h3').textContent = nombre(n);
  }
  function agregarEquipo(id) {
    const [n, nivel] = MAPA.TIPOS[id], m = sec === 'mapas' ? R.mapas[mi] : R.mapas.find(x => x.auto) || R.mapas[0];
    /* Internet, sedes y sitios no son equipos instalados: van solo en el mapa. */
    if (nivel === 0 || MAPA.INFO[id][0] === 'Lugares' || (m && !m.auto && sec === 'mapas')) {
      let x = m; if (!x) { x = { ...mapaVacio(), auto: true }; R.mapas.push(x); if (!R.sec.includes('mapas')) R.sec.push('mapas'); }
      const y = Math.max(60, ...x.nodos.map(q => q.y)), q = { id: uid(), tipo: id, n: nivel === 0 ? n : '', ip: '', det: '', cant: '', x: 90 + x.nodos.length % 6 * 150, y: x.nodos.length ? y + (x.nodos.length % 6 ? 0 : 130) : 60 };
      if (q.n && x.nodos.some(z => z.n === q.n)) q.n += ' ' + (x.nodos.filter(z => z.tipo === id).length + 1);
      x.nodos.push(q); ms = q.id; autoMapa(); if (x.auto && !x.mano && !x.fondo) MAPA.ordenar(x); cambio(); return `${n} agregado al mapa`;
    }
    const pre = MAPA.INFO[id][2], num = R.equipos.reduce((a, f) => { const z = new RegExp('^' + pre + '-?(\\d+)$', 'i').exec(f.n.trim()); return z ? Math.max(a, +z[1]) : a; }, 0) + 1, nom = `${pre}-${String(num).padStart(2, '0')}`;
    if (!R.sec.includes('equipos')) R.sec.push('equipos');
    const vacia = R.equipos.findIndex(f => !f._k && !f._i && def('equipos').cols.every(c => !f[c.k].trim())), f = { ...filaNueva(def('equipos')), n: nom, tipo: n, con: $('#iCon')?.value || '', _i: id };
    if (vacia < 0) R.equipos.push(f); else R.equipos[vacia] = f;
    autoMapa(true); cambio(); return `${nom} agregado`;
  }
  const opcPegar = v => `<option value="">Elegir después (se sugiere una conexión)</option>${destinos('equipos').map(([n, d]) => `<option value="${esc(n)}" ${n === v ? 'selected' : ''}>${esc(n)}${d ? ' · ' + esc(d) : ''}</option>`).join('')}`;
  function abrirIconos(tit, fn, varios) {
    let d = $('#iconos');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'iconos'; document.body.append(d);
      d.addEventListener('close', () => { d.innerHTML = ''; if (R && modo === 'editar' && elegir.varios) pintarEditor(); });
      d.addEventListener('click', e => { if (e.target === d) d.close(); });
      d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'qi') { e.preventDefault(); if (e.target.value.trim()) d.querySelector('.rej button')?.click(); } });
    }
    elegir = { fn, varios }; d.setAttribute('aria-label', tit);
    d.innerHTML = `<div class="i-cab"><div class="f-cab"><b>${esc(tit)}</b><button class="btn s ${varios ? 'pri' : ''}" data-a="cerrarIconos">${varios ? 'Listo' : 'Cancelar'}</button></div><input id="qi" type="search" placeholder="Buscar: switch, cámara, puerta, antena…" aria-label="Buscar ícono" autocomplete="off">${varios && !(sec === 'mapas' && R.mapas[mi] && !R.mapas[mi].auto) ? `<label class="i-con">Conectar a<select id="iCon">${opcPegar('')}</select></label>` : ''}<p class="cuantos" role="status"></p></div><div id="ri"></div>`;
    pintarIconos(''); d.showModal(); if (matchMedia('(pointer:fine)').matches) $('#qi').focus(); else d.querySelector('.f-cab button').focus();
  }
  function pintarIconos(q) {
    const l = MAPA.buscar(q), b = k => `<button data-a="ponIcono" data-v="${k}">${MAPA.icono(k, 30)}<span>${MAPA.TIPOS[k][0]}</span></button>`, cats = [...new Set(l.map(k => MAPA.INFO[k][0]))];
    $('#ri').innerHTML = !l.length ? `<p class="vacio">No hay un ícono para «${esc(q)}». Puedes usar el genérico y escribir su nombre.</p><div class="rej">${b('otro')}</div>` : q.trim() ? `<div class="rej">${l.map(b).join('')}</div>` : cats.map(c => `<h3>${c}</h3><div class="rej">${l.filter(k => MAPA.INFO[k][0] === c).map(b).join('')}</div>`).join('');
  }

  /* ---------- Mapas de red ---------- */
  PANEL.mapas = () => {
    const m = R.mapas[mi];
    if (!m) return `<div class="caja vacio-m"><p>Aún no hay mapas en este informe.</p><div class="acc"><button class="btn pri" data-a="mapaEquipos">Generar desde equipos</button><button class="btn" data-a="mapaNuevo">Empezar en blanco</button></div></div>`;
    return `<div class="acc pest">${R.mapas.map((x, i) => `<button class="btn s ${i === mi ? 'sel' : ''}" data-a="mapaVer" data-v="${i}" aria-pressed="${i === mi}">${esc(x.t || 'Mapa ' + (i + 1))}</button>`).join('')}<button class="btn s" data-a="mapaNuevo">Nuevo mapa</button></div>
      <div class="caja"><div class="campos"><label>Título del mapa<input data-o="mapas.${mi}.t" value="${esc(m.t)}" placeholder="Topología general"></label><label>Descripción<input data-o="mapas.${mi}.nota" value="${esc(m.nota)}"></label></div><label class="chk"><input type="checkbox" data-ancha ${m.ancha ? 'checked' : ''}>Usar una página horizontal completa en el PDF</label></div>
      <div class="caja"><div class="herr"><button class="btn pri" data-a="masEquipo">Agregar equipo</button>${m.auto && !m.oc.length ? '' : `<button class="btn" data-a="mapaEquipos">${m.auto ? 'Mostrar equipos ocultos' : 'Dibujar con mis equipos'}</button>`}<button class="btn" data-a="mapaOrdenar" ${m.fondo ? 'disabled' : ''}>Ordenar</button><label class="btn">${m.fondo ? 'Cambiar plano' : 'Poner plano de fondo'}<input type="file" id="plano" accept="image/*" class="oculto"></label>${m.fondo ? '<button class="btn" data-a="sinPlano">Quitar plano</button>' : ''}<button class="btn" data-a="mapaPng">Descargar imagen</button></div>
      <div class="lienzo"><svg id="lienzo" ${MAPA.FUENTE} aria-label="Mapa editable"></svg></div><div id="leyenda"></div></div>
      <div id="ficha-nodo"></div><button class="btn s rojo" data-a="mapaQuitar">Eliminar este mapa</button>`;
  };
  function dibujar() {
    const v = $('#lienzo'), m = R.mapas[mi]; if (!v || !m) return;
    const [w, h] = MAPA.lienzo(m); v.setAttribute('viewBox', `0 0 ${w} ${h}`); v.innerHTML = MAPA.interior(m, ms); v.classList.toggle('uniendo', uniendo);
    $('#leyenda').innerHTML = MAPA.leyenda(m);
  }
  const nombre = n => n.n || MAPA.TIPOS[n.tipo][0];
  function fichaNodo() {
    const c = $('#ficha-nodo'), m = R.mapas[mi]; if (!c || !m) return;
    const i = m.nodos.findIndex(n => n.id === ms), n = m.nodos[i], p = `mapas.${mi}.`, grupo = n?.k?.includes('#');
    const av = avisoSug(m);
    if (!n) { c.innerHTML = av + `<p class="nota">${m.nodos.length ? 'Toca un equipo del mapa para editarlo o conectarlo.' : 'Agrega el primer equipo.'}</p>`; return; }
    const en = m.enlaces.map((e, k) => [e, k]).filter(([e]) => e.a === ms || e.b === ms);
    c.innerHTML = av + `<div class="caja"><h3>${esc(nombre(n))}</h3>${grupo ? `<p class="nota">${n.k.startsWith('camaras') ? 'Se arma con la tabla de cámaras.' : /^(patch|panel)#/.test(n.k) ? 'Se arma con «Etiquetado de cables». Cambia ahí el destino, el puerto o la etiqueta.' : 'Viene de la columna «Conectado a». Para editarlo, agrégalo como equipo con ese mismo nombre.'}</p>` : ''}<button class="elegir" data-a="iconoNodo">${MAPA.icono(n.tipo)}<span>${MAPA.TIPOS[n.tipo][0]}</span><u>Cambiar ícono</u></button>${grupo ? '' : `<div class="campos tres"><label>Nombre<input data-o="${p}nodos.${i}.n" value="${esc(n.n)}"></label><label>IP<input data-o="${p}nodos.${i}.ip" value="${esc(n.ip)}"></label><label>Detalle<input data-o="${p}nodos.${i}.det" value="${esc(n.det)}" placeholder="Modelo o ubicación"></label><label>Cantidad<input data-o="${p}nodos.${i}.cant" value="${esc(n.cant)}" inputmode="numeric" placeholder="1" ${n.k ? 'disabled' : ''}></label></div>`}
      <h3 class="sep">Conexiones</h3>${en.map(([e, k]) => `<div class="con"><b>${esc(nombre(m.nodos.find(x => x.id === (e.a === ms ? e.b : e.a))))}</b><select data-o="${p}enlaces.${k}.tipo" aria-label="Medio">${opc(Object.keys(MAPA.ENLACES), e.tipo)}</select><input data-o="${p}enlaces.${k}.et" value="${esc(e.et)}" placeholder="Puerto o velocidad" aria-label="Etiqueta" ${/^(patch|panel)#/.test(e.au || '') ? 'readonly' : ''}><button class="quitar" data-a="sinEnlace" data-v="${k}" aria-label="Quitar conexión">✕</button></div>`).join('') || '<p class="nota">Sin conexiones.</p>'}
      <div class="acc"><select id="mCon" aria-label="Conectar con">${m.nodos.filter(x => x.id !== ms && !en.some(([e]) => e.a === x.id || e.b === x.id)).map(x => `<option value="${esc(x.id)}">${esc(nombre(x))}${x.ip ? ' · ' + esc(x.ip) : ''}</option>`).join('')}</select><button class="btn" data-a="unir">Conectar</button><button class="btn" data-a="unirToque" aria-pressed="${uniendo}">${uniendo ? 'Toca el otro equipo…' : 'Conectar tocando'}</button><button class="btn rojo" data-a="sinNodo">Quitar del mapa</button></div></div>`;
  }
  function conectar(a, b) {
    const m = R.mapas[mi]; if (!b || a === b || m.enlaces.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return;
    const N = id => m.nodos.find(n => n.id === id), niv = n => MAPA.TIPOS[n.tipo][1];
    /* El equipo de menor jerarquía es el que queda «conectado a» el otro; si su fila lo permite, se anota en la tabla. */
    const [h, p] = niv(N(a)) >= niv(N(b)) ? [N(a), N(b)] : [N(b), N(a)], f = m.auto && filaDe(h), c = f && MAPA.ORIGEN[h.k.split('.')[0]].con;
    if (c && !f[c].trim()) f[c] = nombre(p);
    else m.enlaces.push({ a: p.id, b: h.id, tipo: MAPA.esEnergia(h.tipo) && MAPA.esEnergia(p.tipo) ? 'Eléctrico' : 'Cobre', et: '', sug: false });
    delete h.sin; if (m.auto) { autoMapa(); if (!m.mano && !m.fondo) MAPA.ordenar(m); } cambio();
  }
  function pintarMapa() {
    const v = $('#lienzo'); if (!v) return;
    dibujar(); fichaNodo();
    let g = null;
    const pt = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse());
    v.onpointerdown = e => {
      if ($('#ficha-nodo').contains(document.activeElement)) document.activeElement.blur();
      const id = e.target.closest('[data-n]')?.dataset.n;
      if (uniendo && id && id !== ms) { conectar(ms, id); uniendo = false; dibujar(); return fichaNodo(); }
      uniendo = false; ms = id || null;
      if (id) { const n = R.mapas[mi].nodos.find(x => x.id === id), p = pt(e); g = { n, dx: n.x - p.x, dy: n.y - p.y }; v.setPointerCapture(e.pointerId); }
      dibujar(); fichaNodo();
    };
    v.onpointermove = e => { if (!g) return; const p = pt(e); g.n.x = Math.max(60, Math.round((p.x + g.dx) / 5) * 5); g.n.y = Math.max(40, Math.round((p.y + g.dy) / 5) * 5); g.mov = true; R.mapas[mi].mano = true; dibujar(); };
    v.onpointerup = v.onpointercancel = () => { if (g?.mov) cambio(); g = null; };
    v.onkeydown = e => {
      const id = e.target.closest('[data-n]')?.dataset.n, d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
      if (!id || !(d || e.key === 'Enter')) return;
      e.preventDefault(); if (uniendo && id !== ms && !d) { conectar(ms, id); uniendo = false; } else ms = id;
      if (d) { const n = R.mapas[mi].nodos.find(x => x.id === id); n.x = Math.max(60, n.x + d[0]); n.y = Math.max(40, n.y + d[1]); R.mapas[mi].mano = true; cambio(); }
      dibujar(); fichaNodo(); v.querySelector(`[data-n="${CSS.escape(id)}"]`)?.focus();
    };
  }
  function ACC_MAPA() {
    const M = () => R.mapas[mi], fin = () => { cambio(); pintarSec(); }, nuevo = () => { R.mapas.push(mapaVacio()); mi = R.mapas.length - 1; ms = null; };
    return {
      mapaNuevo() { nuevo(); fin(); },
      mapaVer(i) { mi = +i; ms = null; uniendo = false; pintarSec(); },
      mapaQuitar() { if (confirm('¿Eliminar este mapa?')) { if (M().auto) R.autoMapa = false; R.mapas.splice(mi, 1); mi = 0; ms = null; fin(); } },
      mapaEquipos() {
        let m = R.mapas.find(x => x.auto) || M();
        if (!MAPA.elementos(R, clave).length) return aviso('Primero agrega equipos o cámaras en sus apartados.', true);
        if (!m) { nuevo(); m = M(); }
        if (!m.auto) { m.auto = true; m.mano = m.nodos.length > 0; }
        R.autoMapa = true; m.oc = []; if (!R.sec.includes('mapas')) R.sec.push('mapas');
        autoMapa(); mi = R.mapas.indexOf(m); fin();
      },
      mapaOrdenar() { M().mano = false; MAPA.ordenar(M()); fin(); },
      unir() { conectar(ms, $('#mCon').value); dibujar(); fichaNodo(); },
      verMapa() { const i = R.mapas.findIndex(m => m.auto); if (!R.sec.includes('mapas')) R.sec.push('mapas'); A.sec('mapas'); if (i > 0) A.mapaVer(i); },
      iconoNodo() { const m = M(), n = m.nodos.find(x => x.id === ms); abrirIconos('Ícono de ' + nombre(n), id => { const f = filaDe(n); if (f && n.k.startsWith('equipos.')) ponerIcono(f, id); else { n.tipo = id; if (n.k) n.ic = id; } autoMapa(); cambio(); dibujar(); fichaNodo(); }); },
      unirToque() { uniendo = !uniendo; dibujar(); fichaNodo(); },
      sinEnlace(k) {
        const m = M(), e = m.enlaces.splice(+k, 1)[0], n = e.au && m.nodos.find(x => x.k === e.au);
        /* La conexión viene de la tabla: se borra también allí para que no vuelva a aparecer. */
        if (n) { n.sin = true; const f = filaDe(n), c = MAPA.ORIGEN[n.k.split('.')[0]]?.con; if (f && c) { f[c] = ''; if ('pto' in f) f.pto = ''; } }
        autoMapa(); cambio(); dibujar(); fichaNodo();
      },
      sinNodo() { const m = M(), n = m.nodos.find(x => x.id === ms); if (n.k) { m.oc.push(n.k); aviso('Oculto en el mapa. Sigue en su tabla.'); } m.nodos = m.nodos.filter(n => n.id !== ms); m.enlaces = m.enlaces.filter(e => e.a !== ms && e.b !== ms); ms = null; cambio(); pintarSec(); },
      confirmar() {
        const m = sec === 'mapas' ? M() : R.mapas.find(x => x.auto);
        m.enlaces.filter(e => e.sug).forEach(e => {
          e.sug = false; const n = m.nodos.find(x => x.k && x.k === e.au), p = n && m.nodos.find(x => x.id === (e.a === n.id ? e.b : e.a)); if (!p) return;
          const c = MAPA.ORIGEN[n.k.split(/[.#]/)[0]]?.con; if (!c) return;
          (n.k.includes('#') ? R.camaras.filter(f => !f.con.trim()) : [filaDe(n)]).forEach(f => { if (f && !f[c].trim()) f[c] = nombre(p); });
        });
        fin(); aviso('Conexiones confirmadas');
      },
      sinPlano() { M().fondo = null; fin(); },
      async mapaPng() {
        const m = M(); if (!m.nodos.length && !m.fondo) return aviso('El mapa está vacío.', true);
        const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MAPA.svg(m)); await i.decode();
        const k = Math.min(2, 6000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
        const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = (R.numero + ' - ' + (m.t || 'Mapa de red')).replace(/[\\/:*?"<>|]+/g, ' ') + '.png'; a.click();
      }
    };
  }

  /* ---------- Acciones ---------- */
  const filaNueva = s => Object.fromEntries(s.cols.filter(c => !c.calc).map(c => [c.k, c.op ? c.op[0] : '']));
  const poner = (ruta, v) => { const p = ruta.split('.'), u = p.pop(); p.reduce((o, k) => o[k], R)[u] = v; cambio(); };
  const A = {
    async inicio() { if (await asegurar()) { await pintarLista(); NUBE.sincronizar(); } },
    cuenta: () => pintarCuenta(),
    async google() { const b = $('.google'); b.disabled = true; let x; try { x = await NUBE.google(); } catch (e) { x = 'No hay conexión con el servidor.'; } if (x) { b.disabled = false; $('#err').textContent = x; } },
    olvido() { pintarAcceso('olvido', $('[name=e]')?.value.trim()); },
    verClave(_, b) { const i = b.previousElementSibling, v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Ocultar contraseña' : 'Mostrar contraseña'); },
    async salir(_, b) {
      if (b.disabled) return; b.disabled = true;
      try {
        if (!await asegurar()) return;
        if (await NUBE.pendientes()) aviso('Subiendo tus últimos cambios…');
        const n = await NUBE.subirYa(15000);
        if (n && !confirm(`Hay ${n} cambio(s) sin subir. Si cierras sesión ahora, se perderán. ¿Cerrar de todos modos?`)) return;
        const u = ALMACEN.uid; R = null; clearTimeout(reloj); reloj = null;
        await NUBE.salir(); if (u) await ALMACEN.vaciar(u);
        await pintarLista(); scrollTo(0, 0); aviso('Sesión cerrada');
      } finally { b.disabled = false; }
    },
    async mover() {
      const D = ALMACEN.de(null), ya = new Set((await ALMACEN.indice()).map(r => r.id)); let n = 0;
      for (const x of await D.lista()) { const viejo = x.id, r = normalizar(x); if (r) { if (ya.has(r.id)) r.id = uid(); await ALMACEN.guardar(r); n++; await D.borrar(viejo); } }
      await pintarLista(); aviso(n + ' informe(s) pasados a tu cuenta'); NUBE.sincronizar();
    },
    async quitarFotoPerfil() { if (!confirm('¿Quitar tu foto de perfil?')) return; await NUBE.ponerFoto(''); refrescarCuenta(true); aviso('Foto quitada'); },
    async olvidoCuenta() { const c = NUBE.correo(); if (!confirm(`Te enviaremos un enlace a ${c} para crear una contraseña nueva. ¿Continuar?`)) return; const x = await NUBE.recuperar(c); aviso(x || 'Enlace enviado. Revisa tu correo.', !!x); },
    async cerrarOtras() { if (!confirm('Se cerrará tu sesión en los demás equipos, también en SICAP. ¿Continuar?')) return; const x = await NUBE.cerrarOtras(); aviso(x || 'Sesión cerrada en los demás equipos', !!x); },
    async nuevo(k) { const p = PLANTILLAS[k], r = base(); Object.assign(r, { tipo: k, titulo: p.titulo, sec: [...p.sec], alcance: p.alcance, seguridad: (p.seguridad || []).map(f => ({ ...f })), tecnico: ALMACEN.perfil().nombre || listado[0]?.tecnico || '', numero: await siguiente(k) }); r.firmas.tecnico.nombre = ALMACEN.perfil().nombre; r.firmas.tecnico.cargo = ALMACEN.perfil().cargo; R = r; paso = 1; sec = ''; pintarEditor(); estadoG(''); scrollTo(0, 0); },
    filtro(v) { filtro = v || ''; items(); },
    async abrir(id) { if (abriendo) return; const mia = pant, r = await traer(id); if (!r || mia !== pant || modo !== 'lista') return; R = r; paso = 1; sec = ''; pintarEditor(); scrollTo(0, 0); },
    async duplicar(id) {
      const r = await traer(id), n = base(); if (!r) return;
      Object.assign(r, { id: n.id, numero: await siguiente(r.tipo), estado: 'Borrador', fecha: hoy(), inicio: '', fin: '', orden: '', resumen: '', conclusiones: '', fechaEntrega: '', obsEntrega: '', fotos: INFORME.esPre(r) ? r.fotos : [], hallazgos: [], firmas: n.firmas, mod: Date.now() });
      /* Las mediciones pertenecen al trabajo original: no se copian. */
      r.version = '1.0'; r.seguridad.forEach(f => { f.estado = 'Pendiente'; f.obs = ''; }); r.actividades.forEach(f => { f.estado = 'Pendiente'; f.fecha = ''; });
      SECCIONES.filter(s => s.prueba).map(s => s.id).forEach(t => r[t].forEach(f => { f.res = 'Pendiente'; ['long', 'perd', 'obt', 'obs', 'med', 'voc', 'isc'].forEach(k => { if (k in f) f[k] = ''; }); }));
      R = r; paso = 1; sec = ''; await guardar(); pintarEditor(); aviso(INFORME.esPre(r) ? 'Copia creada sin firmas. Revisa precios y validez.' : 'Copia creada sin fotos, firmas ni mediciones');
    },
    async borrar(id) { const r = listado.find(x => x.id === id); if (confirm(`¿Eliminar ${r.numero} de ${r.cliente.empresa || 'sin cliente'}? No se puede deshacer.`)) { await ALMACEN.borrar(id); pintarLista(); NUBE.pronto(); } },
    async copia(id) { const r = await traer(id); if (r) bajar(archivo(r) + '.json', { informes: [r] }); },
    async copiaTodo() {
      const faltan = (await ALMACEN.indice()).filter(r => r.nube);
      if (faltan.length) { aviso('Descargando tus informes…'); try { for (const r of faltan) await NUBE.traer(r.id); } catch (e) { console.warn(e); return aviso('No se pudieron descargar todos los informes. Revisa tu conexión e intenta de nuevo.', true); } }
      const l = await ALMACEN.lista(); if (!l.length) return aviso('Aún no tienes informes.'); bajar('informes-' + hoy() + '.json', { informes: l }); },
    async paso(n) {
      n = +n; mi = 0; ms = null; uniendo = mas = false;
      if (n === 4) return A.ver();
      paso = n; const l = lasDe(n).filter(s => R.sec.includes(s.id)); sec = n === 1 ? '' : (l.find(s => INFORME.vacia(R, s)) || l[0])?.id || '';
      pintarEditor(); scrollTo(0, 0);
    },
    sec(id) { paso = DATOS.pasoDe(id); sec = ''; pintarEditor(); if (paso > 1) A.abrirSec(id); else scrollTo(0, 0); },
    abrirSec(id) { sec = sec === id ? '' : id; mi = 0; ms = null; uniendo = mas = false; pintarEditor(); const b = $('#b-' + id); b.querySelector('button').focus({ preventScroll: true }); scrollTo(0, b.getBoundingClientRect().top + scrollY - barra.offsetHeight - 12); },
    quitarSec() { if (!INFORME.vacia(R, def(sec)) && !confirm('Este apartado dejará de salir en el documento. Los datos no se borran. ¿Quitarlo?')) return; R.sec = R.sec.filter(x => x !== sec); sec = ''; cambio(); pintarEditor(); },
    masCols() { mas = true; pintarSec(); },
    async ver() { autoMapa(); await asegurar(); pintarVista(); scrollTo(0, 0); },
    async entregar() { R.estado = 'Final'; cambio(); pintarVista(); await A.pdf(); },
    async compartir(id) {
      const r = R || listado.find(x => x.id === id); if (!r) return;
      if (R) { autoMapa(); if (!await asegurar()) return; await ALMACEN.leer(R.id) || await ALMACEN.guardar(R); } else if (!await traer(id)) return;
      if (!NUBE.uid()) return aviso('Conéctate a internet para compartir la vista previa.', true);
      COMPARTIR.abrir({ id: r.id, numero: r.numero, estado: r.estado, tipo: r.tipo });
    },
    async usarFirma(id) {
      const o = NUBE.observaciones(R.id).find(x => x.id === id), f = R.firmas.cliente; if (!o) return;
      if (f.img && !confirm('Ya hay una firma de quien recibe. ¿Reemplazarla?')) return;
      if (COMPARTIR.cambioDesde(o, R) && !confirm('El informe cambió después de esta firma. Lo recomendable es pedir que lo firme de nuevo. ¿Ponerla de todas formas?')) return;
      const r = R; let g; try { g = await NUBE.firmaImg(id); } catch (e) { console.warn(e); return aviso('No se pudo traer la firma. Revisa tu conexión.', true); }
      if (R !== r) return; const d = new Date(o.creado);
      Object.assign(f, { nombre: o.autor, cargo: o.cargo, img: g, linea: COMPARTIR.lineaDe(o) }); if (!R.sec.includes('firmas')) R.sec.push('firmas');
      if (!R.fechaEntrega) R.fechaEntrega = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      cambio(); pintarVista(); aviso('Firma puesta en el informe');
    },
    async quitarFirma(id) { if (!confirm('Se descartará esta firma recibida. Si ya la pusiste en el informe, ahí se queda. ¿Continuar?')) return; try { await NUBE.quitarFirma(id); pintarObs(); } catch (e) { console.warn(e); aviso('No se pudo descartar. Revisa tu conexión.', true); } },
    async obsLista(id) { const o = NUBE.observaciones(R.id).find(x => x.id === id); if (!o) return; try { await NUBE.atender(id, !o.resuelta); pintarObs(); aviso(o.resuelta ? 'Observación atendida' : 'Observación reabierta'); } catch (e) { console.warn(e); aviso('No se pudo guardar. Revisa tu conexión.', true); } },
    borrador() { R.estado = 'Borrador'; cambio(); pintarVista(); },
    async pdf() { await Promise.all([...document.querySelectorAll('.informe img')].map(i => i.decode().catch(() => 0))); document.title = archivo(R); window.print(); },
    redactar() { if (!R.resumen.trim() || confirm('¿Reemplazar el resumen actual?')) { R.resumen = INFORME.redactar(R); cambio(); pintarSec(); } },
    norma() { const v = $('#otraNorma').value.trim(); if (v && !R.normas.includes(v)) { R.normas.push(v); cambio(); pintarSec(); } },
    fila() { const s = def(sec), u = R[sec].at(-1), n = filaNueva(s); if (u) s.cols.forEach(c => { if (c.op && !['res', 'estado'].includes(c.k)) n[c.k] = u[c.k]; }); R[sec].push(n); autoMapa(true); cambio(); pintarSec(); document.querySelector('#panel tbody tr:last-child td:not(.f):not(.ic) input').focus(); },
    quitar(i) {
      const f = R[sec][+i], l = fotosDe(sec, f);
      if (l.length && !confirm(`Esta fila tiene ${l.length} foto(s), que también se quitarán. ¿Continuar?`)) return;
      R.fotos = R.fotos.filter(x => !l.includes(x)); R[sec].splice(+i, 1); if (sec === 'sinid') autoMapa(); cambio(); pintarSec();
    },
    masCaso() {
      if (!R.sec.includes('sinid')) R.sec.push('sinid');
      R.sinid.push(filaNueva(def('sinid'))); cambio(); if (sec === 'sinid') pintarSec(); else { sec = ''; A.abrirSec('sinid'); }
      const e = [...document.querySelectorAll('.area-e')].pop(); e.scrollIntoView({ block: 'center' }); e.querySelector('input').focus({ preventScroll: true });
    },
    masArea(v) { const [area, trab] = v.split('|'), n = filaNueva(def('rack')), k = R.rack.filter(f => f.area.replace(/ \d+$/, '') === area).length; n.area = area && k ? `${area} ${k + 1}` : area; if (trab) n.trab = trab; R.rack.push(n); cambio(); pintarSec(); const e = document.querySelectorAll('.area-e'); e[e.length - 1].scrollIntoView({ block: 'center' }); if (!area) e[e.length - 1].querySelector('input').focus(); },
    todosEtiqueta() { const l = INFORME.filas(R, 'patch').filter(f => f.estado === 'Identificado'); if (!confirm(`Se marcarán ${l.length} cables como «Etiquetado». ¿Continuar?`)) return; l.forEach(f => f.estado = 'Etiquetado'); cambio(); pintarSec(); },
    traerPuntos() {
      const l = dePuntos(); l.forEach(p => { const m = p.panel.match(/^(.*?)\s*\/\s*(\d+)\s*$/); R.patch.push({ ...filaNueva(def('patch')), panel: m ? m[1] : p.panel.trim(), pto: m ? m[2] : '', id: p.id.trim(), ubi: p.ubi.trim(), ...(p.ubi.trim() && { estado: 'Identificado' }) }); });
      autoMapa(true); cambio(); pintarSec(); aviso(`${l.length} cables agregados. Elige de qué equipo salen.`);
    },
    todosPasa() {
      const l = INFORME.filas(R, sec).filter(f => f.res === 'Pendiente');
      if (!confirm(`Se marcarán ${l.length} como «Pasa». Hazlo solo si ya los probaste. ¿Continuar?`)) return;
      l.forEach(f => f.res = 'Pasa'); cambio(); pintarSec();
    },
    ...ACC_FOTOS(),
    icono(i) { const f = R[sec][+i]; abrirIconos('Elige el ícono', id => { ponerIcono(f, id); autoMapa(true); cambio(); pintarSec(); }); },
    armarRed() {
      const v = id => $('#' + id).value.trim(), num = id => v(id).replace(/^puerto\s+/i, ''), pro = v('wPro'), nuevo = (id, n, o) => { R.equipos.push({ ...filaNueva(def('equipos')), n, tipo: MAPA.TIPOS[id][0], _i: id, ...o }); };
      R.equipos = [];
      const rt = pro === 'Otro' ? 'Router principal' : 'Router ' + pro; nuevo('router', rt, { con: pro === 'Otro' ? INTERNET : 'Internet ' + pro, ip: v('wRi') });
      nuevo('switch', 'SW-01', { mod: v('wSm'), con: rt, pto: num('wRp'), ptoe: num('wSp'), etq: v('wRe'), ip: v('wSi') });
      [['wN', 'nvr', 'NVR-01'], ['wT', 'pbx', 'PBX-01']].forEach(([k, id, n]) => { if ($('#' + k).checked) nuevo(id, n, { con: 'SW-01', pto: num(k + 's'), ptoe: num(k + 'p'), etq: v(k + 'e'), ip: v(k + 'i') }); });
      autoMapa(true); cambio(); pintarSec(); aviso('Red dibujada. Sigue con «Etiquetado de cables».');
    },
    masEquipo() { let n = 0; abrirIconos('Agregar equipos', id => { const t = agregarEquipo(id); n++; $('#iconos .cuantos').textContent = `${t}. ${n > 1 ? `Van ${n}.` : 'Puedes elegir otro.'}`; const c = $('#iCon'); if (c) c.innerHTML = opcPegar(c.value); }, true); },
    ponIcono(id) { elegir.fn(id); if (!elegir.varios) $('#iconos').close(); },
    cerrarIconos() { $('#iconos').close(); },
    generar() {
      const n = +$('#gN').value, de = +$('#gDe').value, pan = $('#gPan').value.trim();
      if (!Number.isInteger(n) || n < 1 || n > 500 || !Number.isInteger(de) || de < 0) return aviso('Escribe una cantidad entre 1 y 500 y un número inicial válido.', true);
      const s = def(sec), g = s.gen, pre = $('#gPre').value, d = Math.max(2, String(de + n - 1).length);
      const sw = $('#gCon')?.value || '', es = x => x.trim().toLowerCase() === sw.toLowerCase(), uso = new Set([...R.patch.map(f => f.con.split('/')).filter(x => es(x[0])).map(x => +x[1]), ...R.equipos.filter(f => es(f.con)).map(f => +f.pto), ...R.equipos.filter(f => es(f.n)).map(f => +f.ptoe)]);
      /* Se saltan los puertos ya ocupados, incluido el de la WAN. */
      let c0 = 0; const libre = () => { do c0++; while (uso.has(c0)); return c0; };
      const p0 = g.pto ? Math.max(0, ...R[sec].filter(f => f[g.pan].trim().toLowerCase() === pan.toLowerCase()).map(f => +f[g.pto] || 0)) : 0;
      for (let i = 0; i < n; i++) R[sec].push({ ...filaNueva(s), id: pre + String(de + i).padStart(d, '0'), ubi: $('#gUbi').value.trim(), ...(g.pto ? { ...(pan && { [g.pan]: pan, [g.pto]: String(p0 + i + 1) }), ...(sw && { con: `${sw} / ${libre()}` }) } : { [g.pan]: pan ? `${pan} / ${de + i}` : '' }), [g.sel]: $('#gSel').value, ...(s.id === 'patch' && { serv: $('#gServ').value }) });
      autoMapa(true); cambio(); pintarSec(); aviso(`${n} ${s.fila}s creados`.replace('cámaras creados', 'cámaras creadas'));
    },
    masO(k) { R[k].push(k === 'configs' ? { t: '', nota: '', texto: '' } : { sev: 'Medio', t: '', d: '', rec: '' }); cambio(); pintarSec(); },
    quitarO(v) { const [k, i] = v.split('.'), o = R[k][i]; if ((o.t || o.texto || o.d) && !confirm('¿Quitar este elemento?')) return; R[k].splice(+i, 1); cambio(); pintarSec(); },
    ...ACC_MAPA(),
    borraFirma(k) { R.firmas[k].img = ''; delete R.firmas[k].linea; cambio(); pintarSec(); }
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    try { await A[b.dataset.a](b.dataset.v, b); } catch (x) { console.error(x); aviso('No se pudo completar la acción.', true); }
  });

  function celda(ruta, v) {
    const [i, k] = ruta.split('.'), f = R[sec][i]; f[k] = v;
    if (sec === 'fibra' && (k === 'perd' || k === 'lim')) {
      const p = num(f.perd), l = num(f.lim); f.res = p === null || l === null ? 'Pendiente' : p <= l ? 'Pasa' : 'Falla';
      const s = document.querySelector(`[data-t="${i}.res"]`); if (s) s.value = f.res;
    }
    def(sec).cols.filter(c => c.calc).forEach(c => { const o = document.querySelector(`[data-c="${i}.${c.k}"]`); if (o) o.textContent = INFORME.fmt(c.calc(f)) || '—'; });
    cambio();
  }
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (t.id === 'buscar') return items();
    if (t.id === 'qi') return pintarIconos(t.value);
    if (!R) return;
    if (d.k) poner(d.k, t.value); else if (d.o) { poner(d.o, t.value); if (sec === 'mapas') dibujar(); } else if (d.t) celda(d.t, t.value);
  });
  document.addEventListener('focusin', e => { if (e.target.dataset?.t || e.target.dataset?.o) previo = e.target.value; });
  /* Teléfono y tableta: cada botón de foto pregunta si abrir la cámara o la galería. En computadora se abre el selector de archivos. */
  const GAL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5"/><circle cx="15.500" cy="9" r="1.400"/></svg>';
  let directo = false;
  document.addEventListener('click', e => {
    const i = e.target;
    if (directo || i.type !== 'file' || i.accept !== 'image/*' || !matchMedia('(pointer:coarse)').matches) return;
    e.preventDefault();
    const d = document.createElement('dialog'), varias = i.multiple || 'varias' in i.dataset; d.id = 'origen'; d.setAttribute('aria-labelledby', 'or-t');
    d.innerHTML = `<h2 id="or-t">${i.id === 'plano' ? 'Agregar plano' : 'Agregar foto'}</h2><button class="btn pri" data-or="camara">${CAM}Tomar foto</button><button class="btn" data-or="galeria">${GAL}Elegir de la galería</button><button class="btn plano" data-or="">Cancelar</button>`;
    document.body.append(d); d.onclose = () => d.remove();
    d.onclick = x => {
      const b = x.target.closest('[data-or]'); if (!b && x.target !== d) return;
      const o = b ? b.dataset.or : ''; d.close(); if (!o) return;
      /* La cámara entrega una foto a la vez; la galería permite varias. */
      if (varias) i.dataset.varias = ''; i.multiple = varias && o === 'galeria';
      if (o === 'camara') i.setAttribute('capture', i.id === 'fotoPerfil' ? 'user' : 'environment'); else i.removeAttribute('capture');
      /* Si la pantalla se redibujó mientras la cámara estaba abierta, la foto no se pierde. */
      i.onchange = () => { if (i.isConnected) return; document.body.append(i); i.dispatchEvent(new Event('change', { bubbles: true })); i.remove(); };
      directo = true; try { i.click(); } finally { directo = false; }
    };
    d.showModal();
  });
  document.addEventListener('change', async e => {
    const t = e.target, d = t.dataset;
    if (t.id === 'gServ') { const p = t.value === 'Telefonía' ? 'T-' : t.value === 'Cámaras' ? 'C-' : t.value === 'Wi-Fi' ? 'W-' : 'D-'; $('#gPre').value = p; $('#gDe').value = R.patch.filter(f => f.id.startsWith(p)).length + 1; $('#gPan').placeholder = p === 'T-' ? 'PP-TEL' : 'PP1'; const x = p === 'T-' && R.equipos.find(f => MAPA.tipoDe(f) === 'pbx'); if (x) $('#gCon').value = x.n.trim(); return; }
    if (t.id === 'agregar') { if (t.value) { R.sec.push(t.value); cambio(); sec = ''; A.abrirSec(t.value); } return; }
    if (d.norma) { R.normas = t.checked ? [...R.normas, d.norma] : R.normas.filter(x => x !== d.norma); return cambio(); }
    if ('ancha' in d) { R.mapas[mi].ancha = t.checked; return cambio(); }
    if (t.id === 'plano' && t.files[0]) {
      const m = R.mapas[mi];
      try { const src = await reducir(t.files[0]), i = new Image(); i.src = src; await i.decode(); m.fondo = { src, w: i.naturalWidth, h: i.naturalHeight }; cambio(); pintarSec(); }
      catch (x) { aviso('No se pudo leer el plano. Usa una imagen JPG o PNG.', true); }
      return;
    }
    if ('claves' in d) { R.ocultarClaves = t.checked; return cambio(); }
    if (t.id === 'fotoPerfil' && t.files[0]) {
      let s; try { s = await CUENTA.encuadrar(t.files[0]); } catch (x) { console.warn(x); t.value = ''; return aviso('No se pudo leer la foto. Usa una imagen JPG o PNG.', true); }
      t.value = ''; if (!s) return;
      await NUBE.ponerFoto(s); refrescarCuenta(true); return aviso('Foto de perfil actualizada');
    }
    if (t.id === 'fotos') return agregarFotos([...t.files], null);
    if (d.cb !== undefined || d.cp !== undefined) return cambiarCon(t);
    if (d.t && MAPA.ORIGEN[sec]) return trasCelda(t);
    if (d.t && sec === 'sinid') { autoMapa(); return cambio(); }
    if (d.o && /^mapas\.\d+\.enlaces\.\d+\.et$/.test(d.o)) return trasPuerto(t);
    if (d.o && /^mapas\.\d+\.nodos\./.test(d.o)) return trasNodo(t);
    if (d.foto) return agregarFotos([...t.files], R[sec][+d.foto], d.fase);
    if (t.id === 'otraFoto') return agregarFotos([...t.files], ver.fila, ver.s === 'rack' ? ver.l[ver.p]?.fase : undefined);
    if (t.id === 'refFoto') { const [k, i] = t.value.split('#'); ver.l[ver.p].ref = k ? k + '.' + clave(R[k][+i]) : ''; cambio(); return pintarFoto(); }
    if (t.id === 'imp' && t.files[0]) {
      try {
        const j = JSON.parse(await t.files[0].text()), l = (Array.isArray(j.informes) ? j.informes : []).map(normalizar).filter(Boolean);
        if (!l.length) throw new Error('sin informes');
        const ya = new Set((await ALMACEN.indice()).map(r => r.id)), rep = l.filter(r => ya.has(r.id)).length;
        if (rep && !confirm(`${rep} informe(s) ya existen aquí y se reemplazarán por los de la copia. ¿Continuar?`)) { t.value = ''; return; }
        for (const r of l) await ALMACEN.guardar(r);
        await pintarLista(); NUBE.pronto(); aviso(l.length + ' informe(s) importados');
      } catch (x) { console.error(x); t.value = ''; aviso('Ese archivo no es una copia válida de informes.', true); }
    }
  });
  /* Pegar un bloque de Excel en una tabla. */
  document.addEventListener('paste', e => {
    const c = e.target.dataset?.t; if (!c || !R) return;
    const tx = e.clipboardData.getData('text').replace(/\r/g, '').replace(/\n$/, ''); if (!/[\t\n]/.test(tx)) return;
    e.preventDefault();
    const s = def(sec), V = visibles(s), [i0, k0] = c.split('.'), c0 = V.findIndex(x => x.k === k0);
    tx.split('\n').forEach((l, i) => {
      const n = +i0 + i; if (!R[sec][n]) R[sec].push(filaNueva(s));
      l.split('\t').forEach((v, j) => {
        const col = V[c0 + j]; if (!col) return; v = v.trim();
        if (col.calc) return; if (col.op) { const n2 = x => x.toLowerCase().replace(/\s/g, ''), o = col.op.find(o => n2(o) === n2(v)); if (o) R[sec][n][col.k] = o; }
        else if (col.k === 'fecha') { const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); R[sec][n].fecha = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : v; }
        else R[sec][n][col.k] = v;
      });
      if (sec === 'fibra') { const f = R.fibra[n], p = num(f.perd), q = num(f.lim); if (p !== null && q !== null) f.res = p <= q ? 'Pasa' : 'Falla'; }
    });
    autoMapa(true); cambio(); pintarSec();
  });
  navigator.storage?.persist?.();
  /* Aviso de privacidad: informativo, porque solo se guarda lo necesario para funcionar. */
  const AVISO = 'inf-privacidad', VIGENTE = '2026-12-28';
  let visto = null; try { visto = localStorage.getItem(AVISO); } catch (e) {}
  if (visto !== VIGENTE) {
    const c = document.createElement('section'); c.id = 'privacidad'; c.setAttribute('aria-label', 'Aviso de privacidad y cookies');
    c.innerHTML = '<p><b>Tu privacidad.</b> Guardamos solo lo necesario para mantener tu sesión y tus informes. Sin publicidad ni seguimiento. <a href="privacidad.html" target="_blank" rel="noopener">Privacidad y cookies</a></p><button class="btn pri">Entendido</button>';
    c.querySelector('button').onclick = () => { try { localStorage.setItem(AVISO, VIGENTE); } catch (e) {} c.remove(); };
    document.body.insertBefore(c, $('#aviso'));
  }
  const V = NUBE.vuelta; if (V.espera) pintarAcceso('espera'); else pintarLista();
  (async () => {
    await NUBE.iniciar(deNube, () => R?.id || null);
    if (V.error && !NUBE.uid()) pintarAcceso('entrar', '', V.error);
    else if (V.espera && !NUBE.uid() && modo === 'cuenta') pintarAcceso('entrar', '', 'No se pudo confirmar tu cuenta. Intenta de nuevo.');
    else if (['lista', 'portada'].includes(modo) || (V.espera && !$('[data-form=clave]') && $('.acceso'))) await pintarLista();
    await NUBE.sincronizar(); items();
  })();
})();

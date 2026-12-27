/* Acceso y lista de desplazes. */
(async () => {
  const app = $('#app'); let datos = null, filtro = 'todos', texto = '';
  const pedir = async q => { const { data, error: e } = await q; if (e) throw e; return data; };

  function acceso() {
    document.body.className = 'fuera'; $('#cuenta').innerHTML = '';
    app.innerHTML = `<div class="login"><section class="lg-i"><div class="lg-m">${MARCA}<b>Desplaze Fibra Óptica</b></div><div><h1>Planifique y controle su red de fibra óptica</h1><p>Mapa de la red, hilos, cajas NAP, materiales y potencia en cada cliente, en un solo lugar.</p></div>
      <div class="mv"><article><h2>Misión</h2><p>Ejecutar los desplazes de red de fibra óptica con criterios técnicos, de seguridad y trazabilidad, minimizando el impacto en el servicio de nuestros clientes.</p></article><article><h2>Visión</h2><p>Ser la plataforma de referencia para la gestión de desplazes de fibra óptica, integrando cartografía, inventario de red y validación de potencia óptica en un solo flujo de trabajo.</p></article></div></section>
      <main class="lg-f"><form id="entrar"><h2>Iniciar sesión</h2><p class="nota">Ingrese con la cuenta que le asignó su administrador.</p><label class="cp">Correo electrónico<input id="correo" type="email" autocomplete="username" required></label><div class="cp"><label for="clave">Contraseña</label><span class="ver"><input id="clave" type="password" autocomplete="current-password" required><button type="button" id="mostrar" aria-pressed="false">Mostrar</button></span></div><p class="mal" id="mal" role="alert"></p><button class="btn pri ancho">Ingresar</button><p class="nota">¿Olvidó su contraseña? Solicite una nueva a su administrador.</p></form></main></div>`;
    $('#mostrar').onclick = e => { const c = $('#clave'), v = c.type === 'password'; c.type = v ? 'text' : 'password'; e.target.textContent = v ? 'Ocultar' : 'Mostrar'; e.target.setAttribute('aria-pressed', String(v)); };
    $('#entrar').onsubmit = async e => {
      e.preventDefault(); const b = $('.pri', e.target); b.disabled = true; b.textContent = 'Ingresando…'; $('#mal').textContent = '';
      let f = null; try { const { data, error: x } = await sb.auth.signInWithPassword({ email: $('#correo').value.trim(), password: $('#clave').value }); f = x; if (!x) { SESION.u = data.user; return panel(); } } catch (x) { f = x; }
      b.disabled = false; b.textContent = 'Ingresar'; $('#mal').textContent = /invalid|credential/i.test(f?.message || '') ? 'Correo o contraseña incorrectos.' : error(f);
    };
  }

  async function panel() {
    document.body.className = ''; $('#cuenta').innerHTML = barraCuenta(); SESION.cargarPerfil();
    app.innerHTML = '<main class="cont"><p class="nota">Cargando sus desplazes…</p></main>';
    try {
      const [ps, pu, tr] = await Promise.all([todas(() => sb.from('proyectos').select('*').order('updated_at', { ascending: false }).order('id')), todas(() => sb.from('puntos_fibra').select('proyecto,tipo,estado').order('id')), todas(() => sb.from('tramos_fibra').select('proyecto,estado,longitud_m').order('id'))]);
      datos = ps.map(p => ({ ...p, pu: pu.filter(x => x.proyecto === p.codigo), tr: tr.filter(x => x.proyecto === p.codigo) })); pintar();
    } catch (e) { app.innerHTML = `<main class="cont"><div class="vacio"><b>No se pudo cargar</b><p>${esc(error(e))}</p><button class="btn pri" type="button" id="otra">Intentar de nuevo</button></div></main>`; $('#otra').onclick = panel; }
  }
  const n = (p, t) => p.pu.filter(x => x.tipo === t).length;
  function tarjeta(p) {
    const a = RED.avance(p.pu, p.tr), m = p.tr.reduce((s, t) => s + (t.longitud_m || 0), 0), u = 'mapa-fibra.html?proyecto=' + encodeURIComponent(p.codigo);
    return `<article class="tj"><header><span class="cod">${esc(p.codigo)}</span><span class="et ${esc(p.estado)}">${OBRA[p.estado] || esc(p.estado)}</span></header><h2><a href="${u}">${esc(p.nombre)}</a></h2>${p.descripcion ? `<p class="ds">${esc(p.descripcion)}</p>` : ''}
      <div class="pr"><progress max="100" value="${a.pct}" aria-label="Avance de ${esc(p.nombre)}"></progress><b>${a.pct}%</b></div><p class="nota">${m >= 1000 ? (m / 1000).toFixed(1) + ' km' : num(m) + ' m'} de fibra · ${n(p, 'nap')} NAP · ${n(p, 'cliente')} clientes · ${n(p, 'poste')} postes<br>Actualizado el ${fecha(p.updated_at)}</p>
      <footer><button type="button" class="ic" data-ed="${p.id}" aria-label="Editar ${esc(p.nombre)}" title="Editar datos">${ICO.lapiz}</button><a class="btn" href="${u}&ver=potencia">Potencia</a><a class="btn pri" href="${u}">Abrir mapa</a></footer></article>`;
  }
  function pintar() {
    if (!datos.length) { app.innerHTML = `<main class="cont"><div class="vacio gran"><b>Cree su primer desplaze</b><p>Póngale nombre y empiece a dibujar la red sobre el mapa.</p><button class="btn pri" type="button" data-nuevo>${ICO.mas}Nuevo desplaze</button></div></main>`; return; }
    const pu = datos.flatMap(p => p.pu), tr = datos.flatMap(p => p.tr), km = tr.reduce((s, t) => s + (t.longitud_m || 0), 0) / 1000, c = t => pu.filter(x => x.tipo === t).length;
    app.innerHTML = `<main class="cont"><div class="tit"><h1>Mis desplazes</h1><button class="btn pri" type="button" data-nuevo>${ICO.mas}Nuevo desplaze</button></div>
      <div class="kpis"><div><b>${RED.avance(pu, tr).pct}%</b>Instalado</div><div><b>${km.toLocaleString('es-GT', { maximumFractionDigits: 1 })}</b>km de fibra</div><div><b>${num(c('nap'))}</b>Cajas NAP</div><div><b>${num(c('cliente'))}</b>Clientes</div></div>
      <div class="fil"><input id="q" type="search" placeholder="Buscar por nombre o código" aria-label="Buscar desplaze" value="${esc(texto)}"><div class="seg" role="group" aria-label="Filtrar por estado">${[['todos', 'Todos'], ...Object.entries(OBRA)].map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${filtro === k}">${t}</button>`).join('')}</div></div><div class="rj" id="rj"></div></main>`; rejilla();
  }
  function rejilla() { const l = datos.filter(p => (filtro === 'todos' || p.estado === filtro) && (p.nombre + ' ' + p.codigo).toLowerCase().includes(texto.toLowerCase())); $('#rj').innerHTML = l.map(tarjeta).join('') || '<p class="nota">Ningún desplaze coincide.</p>'; }

  function codigo() { const a = new Date().getFullYear(), k = datos.map(p => p.codigo.match(new RegExp(`^DF-${a}-(\\d+)$`))).filter(Boolean).map(m => +m[1]); return `DF-${a}-${String(Math.max(0, ...k) + 1).padStart(3, '0')}`; }
  function ficha(p) {
    const d = document.createElement('dialog'); d.className = 'dlg'; d.setAttribute('aria-labelledby', 'fi-t');
    d.innerHTML = `<form class="fm"><h2 id="fi-t">${p ? 'Datos del desplaze' : 'Nuevo desplaze'}</h2><label class="cp">Nombre<input id="d-n" required maxlength="120" value="${esc(p?.nombre || '')}" placeholder="Ej. Zona 4, colonia Las Flores"></label><label class="cp m">Código<input id="d-c" required maxlength="30" value="${esc(p?.codigo || codigo())}"${p ? ' readonly' : ''}></label><label class="cp m">Estado<select id="d-e">${Object.entries(OBRA).map(([k, t]) => `<option value="${k}"${k === p?.estado ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="cp">Descripción<textarea id="d-d" rows="3" maxlength="1000">${esc(p?.descripcion || '')}</textarea></label><p class="mal" role="alert"></p><div class="fila-b">${p ? '<button type="button" class="btn rojo" data-x>Eliminar</button>' : ''}<button type="button" class="btn" data-c>Cancelar</button><button class="btn pri">${p ? 'Guardar' : 'Crear y abrir mapa'}</button></div></form>`;
    document.body.append(d); d.onclose = () => d.remove(); $('[data-c]', d).onclick = () => d.close(); d.showModal();
    $('form', d).onsubmit = async e => {
      e.preventDefault(); const b = $('.pri', d), f = { nombre: $('#d-n').value.trim(), estado: $('#d-e').value, descripcion: $('#d-d').value.trim() || null }; if (!p) f.codigo = $('#d-c').value.trim(); if (!f.nombre || (!p && !f.codigo)) return; b.disabled = true;
      try { if (p) { f.updated_at = new Date().toISOString(); await pedir(sb.from('proyectos').update(f).eq('id', p.id)); Object.assign(p, f); d.close(); pintar(); aviso('Cambios guardados'); } else { await pedir(sb.from('proyectos').insert(f)); location.href = 'mapa-fibra.html?proyecto=' + encodeURIComponent(f.codigo); } }
      catch (x) { b.disabled = false; $('.mal', d).textContent = error(x); }
    };
    if (p) $('[data-x]', d).onclick = async () => {
      d.close(); if (!await confirmar(`Eliminar «${p.nombre}»`, `Se borrarán sus ${p.pu.length} elementos y ${p.tr.length} tramos. No se puede deshacer.`, 'Eliminar desplaze')) return;
      try { for (const t of ['tramos_fibra', 'puntos_fibra']) await pedir(sb.from(t).delete().eq('proyecto', p.codigo)); await pedir(sb.from('proyectos').delete().eq('id', p.id)); datos = datos.filter(x => x !== p); pintar(); aviso('Desplaze eliminado'); } catch (x) { aviso(error(x), { mal: true }); panel(); }
    };
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-nuevo],[data-ed],[data-f]'); if (!b) return; if (b.dataset.nuevo !== undefined) return ficha(); if (b.dataset.ed) return ficha(datos.find(p => String(p.id) === b.dataset.ed)); filtro = b.dataset.f; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); rejilla(); });
  document.addEventListener('input', e => { if (e.target.id === 'q') { texto = e.target.value; rejilla(); } });
  try { await SESION.abrir() ? panel() : acceso(); } catch (e) { acceso(); }
})();

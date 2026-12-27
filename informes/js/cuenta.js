/* Mi cuenta: perfil, empresa, contraseña, sesiones y respaldo. */
window.CUENTA = (function () {
  const { esc } = MAPA, LADO = 320;
  const iniciales = (n, c) => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p.length > 1 ? p[0][0] + p[1][0] : (p[0] || c || '?')[0])).toUpperCase(); };
  function avatar(cl = '') {
    const f = NUBE.foto(); return `<span class="avatar ${cl}" aria-hidden="true">${f ? `<img src="${esc(f)}" alt="">` : esc(iniciales(ALMACEN.perfil().nombre, NUBE.correo()))}</span>`;
  }
  const seccion = (t, d, c) => `<section class="aj"><div><h2>${t}</h2><p>${d}</p></div><div class="caja">${c}</div></section>`;
  function html() {
    const em = ALMACEN.empresa(), p = ALMACEN.perfil(), clave = NUBE.conClave();
    const e = (k, l, cl = '') => `<label class="${cl}">${l}<input data-e="${k}" name="${k}" value="${esc(em[k])}"></label>`;
    return `<div class="cont medio ajustes"><h1>Mi cuenta</h1>
      <div class="perfil">${avatar('gran')}<div><b>${esc(p.nombre || NUBE.correo())}</b>${p.nombre ? `<span>${esc(NUBE.correo())}</span>` : ''}${p.cargo ? `<span>${esc(p.cargo)}</span>` : ''}
        <div class="acc"><label class="btn s">${NUBE.foto() ? 'Cambiar foto' : 'Agregar foto'}<input type="file" id="fotoPerfil" accept="image/*" class="oculto"></label>${p.foto ? '<button class="btn s" data-a="quitarFotoPerfil">Quitar foto</button>' : ''}</div></div></div>
      ${seccion('Perfil', 'Tu nombre y cargo se ponen como técnico responsable en los informes nuevos.', `<form data-form="perfil"><div class="campos"><label>Nombre completo<input name="nombre" value="${esc(p.nombre)}" maxlength="80" autocomplete="name"></label><label>Cargo<input name="cargo" value="${esc(p.cargo)}" maxlength="80" autocomplete="organization-title"></label></div><button class="btn pri">Guardar perfil</button></form>`)}
      ${seccion('Datos de mi empresa', 'Salen en la portada de todos los informes.', `<form data-form="empresa"><div class="campos">${e('nombre', 'Nombre', 'ancho')}${e('nit', 'NIT')}${e('tel', 'Teléfono')}${e('email', 'Correo')}${e('web', 'Sitio web')}${e('dir', 'Dirección', 'ancho')}</div><button class="btn pri">Guardar empresa</button></form>`)}
      ${seccion('Contraseña', 'Es la misma de SICAP: si la cambias aquí, también cambia allá.', `<form data-form="cambio"><input type="text" name="u" value="${esc(NUBE.correo())}" autocomplete="username" hidden>${clave ? PORTADA.clave('Contraseña actual', 'current-password', 0, 'actual', 'c0') : '<p class="nota">Entras con Google. Si creas una contraseña, también podrás entrar con tu correo.</p>'}${PORTADA.clave('Contraseña nueva', 'new-password', 8, 'nueva', 'c1')}${PORTADA.clave('Repite la contraseña nueva', 'new-password', 8, 'otra', 'c2')}<p class="nota">Usa al menos 8 caracteres.</p><p class="error" id="err" role="alert"></p><button class="btn pri">${clave ? 'Cambiar contraseña' : 'Crear contraseña'}</button>${clave ? '<button type="button" class="enlace" data-a="olvidoCuenta">Olvidé mi contraseña actual</button>' : ''}</form>`)}
      ${seccion('Sesiones', 'Úsalo si perdiste un teléfono o entraste en una computadora ajena.', '<div class="fila-s"><div><b>Otros equipos</b><span>Cierra tu sesión en todos, menos en este. También aplica a SICAP y puede tardar hasta una hora.</span></div><button class="btn" data-a="cerrarOtras">Cerrar en otros equipos</button></div><div class="fila-s"><div><b>Este equipo</b><span>Tus informes siguen guardados en tu cuenta.</span></div><button class="btn rojo" data-a="salir">Cerrar sesión</button></div>')}
      ${seccion('Respaldo', 'Tus informes ya están en tu cuenta. Esto es una copia adicional en archivo.', '<div class="acc"><button class="btn" data-a="copiaTodo">Descargar todos</button><label class="btn">Importar<input type="file" id="imp" accept=".json,application/json" class="oculto"></label></div>')}</div>`;
  }

  /* Encuadre de la foto: arrastrar para mover, deslizar para acercar. Devuelve un JPEG cuadrado, o null. */
  async function encuadrar(archivo) {
    const u = URL.createObjectURL(archivo), im = new Image();
    try { im.src = u; await im.decode(); } catch (e) { URL.revokeObjectURL(u); throw e; }
    const d = document.createElement('dialog'); d.id = 'encuadre'; d.setAttribute('aria-label', 'Ajustar foto');
    d.innerHTML = `<div class="f-cab"><b>Ajusta tu foto</b></div><div class="en-c"><canvas width="${LADO}" height="${LADO}" tabindex="0" role="img" aria-label="Foto. Arrastra o usa las flechas para moverla."></canvas></div>
      <div class="f-pie"><label>Acercar<input type="range" min="1" max="4" step="0.010" value="1"></label><div class="acc"><button class="btn" value="no">Cancelar</button><button class="btn pri" value="si">Usar esta foto</button></div></div>`;
    document.body.append(d);
    const c = d.querySelector('canvas'), g = c.getContext('2d'), z = d.querySelector('input'), W = im.naturalWidth, H = im.naturalHeight, min = LADO / Math.min(W, H);
    let k = min, x = (LADO - W * k) / 2, y = (LADO - H * k) / 2, a = null;
    const pinta = () => { x = Math.min(0, Math.max(LADO - W * k, x)); y = Math.min(0, Math.max(LADO - H * k, y)); g.fillStyle = '#fff'; g.fillRect(0, 0, LADO, LADO); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, W * k, H * k); };
    const mueve = (dx, dy) => { x += dx; y += dy; pinta(); };
    z.oninput = () => { const n = min * z.value, m = LADO / 2; x = m - (m - x) * n / k; y = m - (m - y) * n / k; k = n; pinta(); };
    c.onpointerdown = e => { a = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!a) return; const s = LADO / c.clientWidth; mueve((e.clientX - a[0]) * s, (e.clientY - a[1]) * s); a = [e.clientX, e.clientY]; };
    c.onpointerup = c.onpointercancel = () => { a = null; };
    c.onwheel = e => { e.preventDefault(); z.value = +z.value - Math.sign(e.deltaY) * .1; z.oninput(); };
    c.onkeydown = e => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (m) { e.preventDefault(); mueve(...m); } };
    pinta(); d.showModal();
    return new Promise(ok => {
      d.onclick = e => { const v = e.target.closest('button')?.value; if (v) d.close(v); };
      d.onclose = () => { const s = d.returnValue === 'si' ? c.toDataURL('image/jpeg', .85) : null; URL.revokeObjectURL(u); d.remove(); ok(s); };
    });
  }
  return { html, avatar, encuadrar };
})();

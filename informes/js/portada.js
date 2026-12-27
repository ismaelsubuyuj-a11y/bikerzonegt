/* Presentación pública. Los ejemplos se generan con el mismo código que los informes reales. */
window.PORTADA = (function () {
  const { esc } = MAPA, WA = 'https://wa.me/50256466948';
  const icono = t => MAPA.TIPOS[t] ? MAPA.icono(t, 28) : `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M21 20H2"/></svg>`;
  /* Muestra del entregable: portada y página del mapa, hechas con el generador real. */
  function hojas(normalizar) {
    const n = (id, tipo, n, ip = '', cant = '') => ({ id, tipo, n, ip, det: '', cant, x: 0, y: 0 }), e = (a, b, tipo = 'Cobre', et = '') => ({ a, b, tipo, et });
    const m = { t: 'Topología general', nota: '', fondo: null, nodos: [n('i', 'internet', 'Internet'), n('r', 'router', 'RT-01', '10.0.0.1'), n('a', 'switch', 'SW-01', '10.0.0.11'), n('b', 'switch', 'SW-02', '10.0.0.12'), n('p', 'ap', 'AP-01', '10.0.0.21'), n('c', 'pc', 'Oficinas', '', '24'), n('v', 'nvr', 'NVR-01', '10.0.0.30'), n('k', 'camara', 'Cámaras', '', '16')],
      enlaces: [e('i', 'r', 'Fibra', '500 Mbps'), e('r', 'a'), e('r', 'b', 'Fibra'), e('a', 'p'), e('a', 'c'), e('b', 'v'), e('b', 'k')] };
    MAPA.ordenar(m);
    const r = normalizar({ sec: ['mapas'], mapas: [m], tipo: 'redes', numero: 'INF-0001', estado: 'Final', titulo: 'Informe de infraestructura de red', proyecto: 'Modernización de la red de datos', cliente: { empresa: 'Nombre de la institución', dep: 'Dirección de Informática', contacto: 'Nombre del destinatario', cargo: 'Director' } });
    const h = document.createElement('div'); h.innerHTML = INFORME.html(r, DATOS.EMPRESA);
    return ['.portada', '.sec'].map(q => `<div class="informe">${h.querySelector(q).outerHTML.replace(/ id="[^"]*"/, '')}</div>`).join('');
  }
  function html(normalizar) {
    return `<div class="inicio">
<section class="heroe"><div><h1>Informes técnicos listos para entregar</h1><p>Registra los equipos desde la obra y mira cómo se arma el mapa de red. Agrega fotos y firmas, y entrega un PDF formal.</p><div class="acc"><button class="btn claro" data-a="cuenta">Iniciar sesión</button><a class="btn borde" href="#trabajos">Ver qué incluye</a></div></div><div class="envivo"></div></section>
<section id="trabajos"><h2>Qué puedes documentar</h2><ul class="tipos">${Object.values(DATOS.PLANTILLAS).filter(p => !p.oculta).map(p => `<li>${icono(p.icono)}<div><b>${esc(p.t)}</b><p>${esc(p.d)}</p></div></li>`).join('')}</ul></section>
<section class="dos-col"><div><h2>Tu cliente recibe un documento formal</h2><p>Portada, índice, tablas, mapa de red, fotos numeradas y firmas, en un PDF tamaño carta listo para imprimir.</p><p>El mapa sale de los equipos que registras, con una librería de más de 100 íconos.</p></div><div class="muestra" inert aria-hidden="true">${hojas(normalizar)}</div></section>
<section><h2>De la obra al cliente en cuatro pasos</h2><ol class="como"><li><b>Datos</b><p>Cliente, lugar y fechas.</p></li><li><b>Trabajo</b><p>Puntos, cámaras y equipos, cada uno con su foto.</p></li><li><b>Cierre</b><p>Fotos, conclusiones y firmas en pantalla.</p></li><li><b>Entregar</b><p>La plataforma avisa si falta algo y genera el PDF.</p></li></ol></section>
<section class="tambien"><h2>Pensado para el trabajo de campo</h2><dl><div><dt>Teléfono, tableta o computadora</dt><dd>Empieza en la obra y termina en la oficina con la misma cuenta.</dd></div><div><dt>La foto va con su punto</dt><dd>Tómala en cada punto, cámara o tablero. Pasa sola al registro fotográfico, numerada y con su nombre.</dd></div><div><dt>Verificación incluida</dt><dd>Avisa si hay puntos sin probar, repetidos o fuera de medida.</dd></div><div><dt>Si se va la señal, sigues</dt><dd>Lo que escribes se guarda en el equipo y se sube al volver la conexión.</dd></div><div><dt>Formato para instituciones</dt><dd>Dependencia, NOG, versión, revisión, aprobación y visto bueno.</dd></div><div><dt>Tus informes son privados</dt><dd>Cada usuario ve únicamente los suyos.</dd></div></dl></section>
<section class="cierre"><h2>Haz tu próximo informe aquí</h2><div class="acc"><button class="btn pri" data-a="cuenta">Iniciar sesión</button><a class="btn" href="${WA}" target="_blank" rel="noopener">Pedir una cuenta por WhatsApp</a></div></section>
<footer>${esc(DATOS.EMPRESA.nombre)}<span>${esc(DATOS.EMPRESA.tel)}</span><span>${esc(DATOS.EMPRESA.email)}</span><a href="privacidad.html">Privacidad y cookies</a></footer></div>`;
  }
  /* ---- Pantallas de acceso ---- */
  const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
  const OJO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="3"/><path class="raya" d="M4 4l16 16"/></svg>';
  const clave = (l, auto, min, n = 'p', id = 'cl') => `<div class="cl"><label for="${id}">${l}</label><div><input id="${id}" type="password" name="${n}" autocomplete="${auto}" ${min ? `minlength="${min}"` : ''} aria-describedby="err" required><button type="button" data-a="verClave" aria-label="Mostrar contraseña" aria-pressed="false">${OJO}</button></div></div>`;
  const correo = v => `<label>Correo electrónico<input type="email" name="e" value="${esc(v)}" autocomplete="username" autocapitalize="none" spellcheck="false" aria-describedby="err" required></label>`;
  const fallo = e => `<p class="error" id="err" role="alert">${esc(e || '')}</p>`;
  const VISTAS = {
    entrar: (c, e) => `<h1>Inicia sesión</h1><p>Usa tu cuenta de SICAP para crear y consultar tus informes.</p>
      <button type="button" class="btn google" data-a="google">${G}Continuar con Google</button><div class="o"><span>o con tu correo</span></div>
      <form data-form="entrar">${correo(c)}${clave('Contraseña', 'current-password')}<button type="button" class="enlace" data-a="olvido">¿Olvidaste tu contraseña?</button>${fallo(e)}<button class="btn pri">Iniciar sesión</button></form>
      <p class="pie-a">¿No tienes cuenta? <a href="${WA}" target="_blank" rel="noopener">Pídela por WhatsApp</a></p>`,
    olvido: c => `<h1>Recupera tu acceso</h1><p>Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p><form data-form="olvido">${correo(c)}${fallo()}<button class="btn pri">Enviar enlace</button></form><p class="pie-a"><button class="enlace" data-a="cuenta">Volver a iniciar sesión</button></p>`,
    enviado: c => `<h1>Revisa tu correo</h1><p>Si <b>${esc(c)}</b> tiene una cuenta, recibirás un enlace en unos minutos. Revisa también el correo no deseado.</p><p class="pie-a"><button class="enlace" data-a="cuenta">Volver a iniciar sesión</button></p>`,
    clave: () => `<h1>Crea tu contraseña nueva</h1><p>Usa al menos 8 caracteres.</p><form data-form="clave">${clave('Contraseña nueva', 'new-password', 8)}${fallo()}<button class="btn pri">Guardar contraseña</button></form>`,
    espera: () => '<h1>Entrando…</h1><p role="status">Estamos confirmando tu cuenta.</p>'
  };
  const acceso = (v, c = '', e = '') => `<div class="acceso"><section><button class="marca" data-a="inicio" aria-label="Conéctate, volver al inicio"><img src="${window.LOGO}" alt="Conéctate" width="129" height="46"></button><div class="a-form">${VISTAS[v](c, e)}</div><small>${esc(DATOS.EMPRESA.nombre)} · <a href="privacidad.html" target="_blank" rel="noopener">Privacidad y cookies</a></small></section><aside><div class="envivo"></div><p>Cada equipo que registras aparece en el mapa de tu informe.</p></aside></div>`;
  const animar = () => { const c = document.querySelector('.envivo'); if (c && c.clientWidth) ENVIVO.iniciar(c); };
  return { html, icono, acceso, animar, clave, WA };
})();

/* Presentación pública. Los ejemplos se generan con el mismo código que los informes reales. */
window.PORTADA = (function () {
  const { esc } = MAPA, WA = 'https://wa.me/50256466948';
  const icono = t => MAPA.TIPOS[t] ? MAPA.icono(t, 28) : `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M21 20H2"/></svg>`;
  function mapa() {
    const n = (id, tipo, n, ip = '', cant = '') => ({ id, tipo, n, ip, det: '', cant, x: 0, y: 0 }), e = (a, b, tipo = 'Cobre', et = '') => ({ a, b, tipo, et });
    const m = { t: 'Ejemplo de mapa de red', nota: '', fondo: null, nodos: [n('i', 'internet', 'Internet'), n('r', 'router', 'RT-01', '10.0.0.1'), n('a', 'switch', 'SW-01', '10.0.0.11'), n('b', 'switch', 'SW-02', '10.0.0.12'), n('p', 'ap', 'AP-01', '10.0.0.21'), n('c', 'pc', 'Oficinas', '', '24'), n('v', 'nvr', 'NVR-01', '10.0.0.30'), n('k', 'camara', 'Cámaras', '', '16')],
      enlaces: [e('i', 'r', 'Fibra', '500 Mbps'), e('r', 'a'), e('r', 'b', 'Fibra'), e('a', 'p'), e('a', 'c'), e('b', 'v'), e('b', 'k')] };
    MAPA.ordenar(m); return `<div class="mapa-demo">${MAPA.svg(m)}</div>${MAPA.leyenda(m)}`;
  }
  function html(normalizar) {
    const r = normalizar({ sec: [], tipo: 'redes', numero: 'INF-0001', estado: 'Final', titulo: 'Informe de infraestructura de red', proyecto: 'Modernización de la red de datos', cliente: { empresa: 'Nombre de la institución', dep: 'Dirección de Informática', contacto: 'Nombre del destinatario', cargo: 'Director' } });
    const hoja = document.createElement('div'); hoja.innerHTML = INFORME.html(r, DATOS.EMPRESA);
    hoja.querySelectorAll('.ficha,.sec').forEach(x => x.remove());
    return `<div class="inicio">
<section class="heroe"><div><h1>Informes técnicos listos para entregar</h1><p>Registra el trabajo desde la obra, agrega fotos y firmas, y entrega un PDF formal a tu cliente.</p><div class="acc"><button class="btn claro" data-a="cuenta">Iniciar sesión</button><a class="btn borde" href="#trabajos">Ver qué incluye</a></div></div><div class="muestra" inert aria-hidden="true">${hoja.innerHTML}</div></section>
<section id="trabajos"><h2>Qué puedes documentar</h2><ul class="tipos">${Object.values(DATOS.PLANTILLAS).filter(p => !p.oculta).map(p => `<li>${icono(p.icono)}<div><b>${esc(p.t)}</b><p>${esc(p.d)}</p></div></li>`).join('')}</ul></section>
<section class="dos-col"><div><h2>El mapa de red se dibuja solo</h2><p>Elige tus equipos en una librería de más de 100 íconos. El mapa crece con cada uno y tú solo confirmas las conexiones.</p><p>También puedes subir un plano y marcar encima los puntos de red.</p></div><div>${mapa()}</div></section>
<section><h2>De la obra al cliente en cuatro pasos</h2><ol class="como"><li><b>Datos</b><p>Cliente, lugar y fechas.</p></li><li><b>Trabajo</b><p>Puntos, cámaras y equipos, cada uno con su foto.</p></li><li><b>Cierre</b><p>Fotos, conclusiones y firmas en pantalla.</p></li><li><b>Entregar</b><p>La plataforma avisa si falta algo y genera el PDF.</p></li></ol></section>
<section class="tambien"><h2>Pensado para el trabajo de campo</h2><dl><div><dt>Teléfono, tableta o computadora</dt><dd>Empieza en la obra y termina en la oficina con la misma cuenta.</dd></div><div><dt>La foto va con su punto</dt><dd>Tómala en cada punto, cámara o tablero. Pasa sola al registro fotográfico, numerada y con su nombre.</dd></div><div><dt>Verificación incluida</dt><dd>Avisa si hay puntos sin probar, repetidos o fuera de medida.</dd></div><div><dt>Si se va la señal, sigues</dt><dd>Lo que escribes se guarda en el equipo y se sube al volver la conexión.</dd></div><div><dt>Formato para instituciones</dt><dd>Dependencia, NOG, versión, revisión, aprobación y visto bueno.</dd></div><div><dt>Tus informes son privados</dt><dd>Cada usuario ve únicamente los suyos.</dd></div></dl></section>
<section class="cierre"><h2>Haz tu próximo informe aquí</h2><div class="acc"><button class="btn pri" data-a="cuenta">Iniciar sesión</button><a class="btn" href="${WA}" target="_blank" rel="noopener">Pedir una cuenta por WhatsApp</a></div></section>
<footer>${esc(DATOS.EMPRESA.nombre)}<span>${esc(DATOS.EMPRESA.tel)}</span><span>${esc(DATOS.EMPRESA.email)}</span></footer></div>`;
  }
  return { html, icono, WA };
})();

/* Diagrama animado de la presentación: una red de ejemplo que se arma equipo por equipo y
   luego muestra el recorrido de los datos. Un solo reloj mueve todo, así la pausa es exacta. */
window.ENVIVO = (function () {
  const { esc, TIPOS } = MAPA, NS = 'http://www.w3.org/2000/svg';
  /* id: [ícono, nombre, IP, equipo del que depende, x e y en pantalla ancha, x e y en teléfono] */
  const RED = {
    i: ['internet', 'Internet', '', null, 320, 40, 180, 40], r: ['router', 'RT-01', '10.0.0.1', 'i', 320, 146, 180, 142],
    a: ['switch', 'SW-01', '10.0.0.11', 'r', 170, 266, 92, 258], b: ['switch', 'SW-02', '10.0.0.12', 'r', 470, 266, 268, 258],
    p: ['ap', 'AP-01', '10.0.0.21', 'a', 90, 386, 46, 374], c: ['pc', 'Oficinas', '24 equipos', 'a', 250, 386, 136, 374],
    v: ['nvr', 'NVR-01', '10.0.0.30', 'b', 390, 386, 224, 374], k: ['cctv', 'Cámaras', '16 equipos', 'b', 550, 386, 314, 374]
  };
  const RUTAS = [['c', 'a', 'r', 'i', 'Las oficinas salen a Internet'], ['k', 'b', 'v', 'Las cámaras graban en NVR-01'], ['i', 'r', 'a', 'p', 'Internet llega a la red Wi-Fi'], ['i', 'r', 'b', 'v', 'Consulta remota de las grabaciones']].map(l => ({ l: l.slice(0, -1), t: l.at(-1) }));
  const FIBRA = ['r', 'b'], PASO = .62, TRAMO = .62, ESPERA = .22, DESCANSO = 1.1;
  const suave = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const PAUSA = '<path d="M8 5v14M16 5v14"/>', SIGUE = '<path d="M7 4.500v15l12-7.500z"/>';

  function iniciar(caja) {
    const chico = caja.clientWidth < 520, ids = Object.keys(RED), xy = id => chico ? RED[id].slice(6, 8) : RED[id].slice(4, 6);
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const trazo = id => {
      const [x2, y2] = xy(id), [x1, y1] = xy(RED[id][3]), a = y1 + (RED[id][3] === 'i' ? 44 : 58), z = y2 - 25, m = (a + z) / 2, d = Math.sign(x2 - x1), q = 9;
      return d ? `M${x1} ${a}V${m - q}Q${x1} ${m} ${x1 + d * q} ${m}H${x2 - d * q}Q${x2} ${m} ${x2} ${m + q}V${z}` : `M${x1} ${a}V${z}`;
    };
    caja.innerHTML = `<div class="ev-cab"><span><i></i>Red de ejemplo</span>${quieto ? '' : `<button type="button" aria-label="Pausar animación"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PAUSA}</svg></button>`}</div>
      <svg viewBox="0 0 ${chico ? 360 : 640} ${chico ? 440 : 452}" ${MAPA.FUENTE} role="img" aria-label="Ejemplo de mapa de red: Internet, un router, dos switches, punto de acceso, oficinas, grabador y cámaras.">
      ${ids.filter(id => RED[id][3]).map(id => `<g data-e="${id}"><path class="ev-l${FIBRA.includes(id) ? ' fibra' : ''}" d="${trazo(id)}"/><path class="ev-f" d="${trazo(id)}"/><path class="ev-p" d="${trazo(id)}"/></g>`).join('')}
      ${ids.map(id => { const [t, n, ip] = RED[id], [x, y] = xy(id); return `<g data-q="${id}" transform="translate(${x} ${y})"><g class="ev-n"><rect x="-29" y="-23" width="58" height="46" rx="7"/><path d="${TIPOS[t][2]}" transform="translate(-15 -15) scale(1.250)"/><text y="38">${esc(n)}</text>${ip ? `<text class="ip" y="52">${esc(ip)}</text>` : ''}</g></g>`; }).join('')}</svg><p class="ev-t"></p>`;
    const svg = caja.querySelector('svg[role]'), txt = caja.querySelector('.ev-t'), boton = caja.querySelector('button');
    const E = {}, Q = {};
    svg.querySelectorAll('[data-e]').forEach(g => { const [l, f, p] = g.children, L = l.getTotalLength(); E[g.dataset.e] = { l, f, p, L }; });
    svg.querySelectorAll('[data-q]').forEach(g => { Q[g.dataset.q] = g.firstElementChild; });
    const decir = t => { if (txt.textContent !== t) txt.textContent = t; };
    if (quieto) { decir('Cada equipo que registras aparece en el mapa del informe.'); return; }

    const FIN = ids.length * PASO + .5;
    let reloj = 0, antes = 0, pausa = false, visible = true, armado = false, ruta = 0, desde = FIN + 1.6, pedida = null, cuadro = 0;
    const ruido = id => { const e = E[id]; e.p.style.opacity = 0; };
    ids.forEach(id => { Q[id].style.opacity = 0; if (E[id]) { E[id].l.style.strokeDasharray = `${E[id].L} ${E[id].L}`; E[id].l.style.strokeDashoffset = E[id].L; ruido(id); } });

    function armar() {
      ids.forEach((id, i) => {
        const t = reloj - .2 - i * PASO, n = suave((t - .25) / .45);
        if (E[id]) E[id].l.style.strokeDashoffset = E[id].L * (1 - suave(t / .5));
        Q[id].style.opacity = n; Q[id].style.transform = `scale(${.8 + .2 * n})`;
        if (t > .1 && t < PASO + .1) decir(RED[id][3] ? `Nueva conexión: ${RED[RED[id][3]][1]} con ${RED[id][1]}` : 'Enlace del proveedor');
      });
      if (reloj < FIN) return;
      armado = true; svg.classList.add('ev-listo'); decir('Toca un equipo para ver su recorrido');
      ids.forEach(id => { Q[id].style.transform = ''; if (E[id]) E[id].l.style.strokeDasharray = E[id].l.style.strokeDashoffset = ''; });
    }
    function recorrer() {
      const s = pedida || RUTAS[ruta], n = s.l.length - 1, t = reloj - desde; if (t < 0) return;
      decir(s.t);
      const k = Math.floor(t / (TRAMO + ESPERA)), u = (t - k * (TRAMO + ESPERA)) / TRAMO;
      s.l.forEach((id, i) => Q[id].classList.toggle('on', i <= k || i === 0));
      ids.forEach(id => { if (E[id]) { const j = s.l.findIndex((x, i) => i < n && (x === id ? RED[x][3] === s.l[i + 1] : RED[s.l[i + 1]][3] === x && s.l[i + 1] === id)); E[id].l.classList.toggle('on', j >= 0 && j < k + (u > .9)); if (j !== k) ruido(id); } });
      if (k < n && u <= 1) {
        const x = s.l[k], y = s.l[k + 1], sube = RED[x][3] === y, e = E[sube ? x : y], c = 34, w = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, d = (e.L + c) * w - c;
        e.p.style.opacity = 1; e.p.style.strokeDasharray = `${c} ${e.L * 2 + c}`; e.p.style.strokeDashoffset = sube ? -(e.L - c - d) : -d;
      }
      if (t > n * (TRAMO + ESPERA) + DESCANSO) { limpiar(); if (pedida) pedida = null; else ruta = (ruta + 1) % RUTAS.length; desde = reloj + .5; }
    }
    function limpiar() { ids.forEach(id => { Q[id].classList.remove('on'); if (E[id]) { E[id].l.classList.remove('on'); ruido(id); } }); }
    function tic(ahora) {
      cuadro = 0; if (!caja.isConnected) return ojo.disconnect();
      reloj += Math.min(.05, (ahora - (antes || ahora)) / 1000); antes = ahora;
      if (armado) recorrer(); else armar();
      seguir();
    }
    function seguir() { const va = !pausa && visible; svg.classList.toggle('ev-alto', !va); if (va && !cuadro) cuadro = requestAnimationFrame(tic); if (!va) { cancelAnimationFrame(cuadro); cuadro = 0; antes = 0; } }
    const ojo = new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; seguir(); }); ojo.observe(caja);
    boton.onclick = () => { pausa = !pausa; boton.setAttribute('aria-label', pausa ? 'Reanudar animación' : 'Pausar animación'); boton.firstElementChild.innerHTML = pausa ? SIGUE : PAUSA; caja.classList.toggle('ev-pausa', pausa); seguir(); };
    svg.onclick = e => {
      let id = e.target.closest('[data-q]')?.dataset.q; if (!id || !armado) return;
      const l = [id]; while (RED[id][3]) l.push(id = RED[id][3]);
      limpiar(); pedida = l.length > 1 ? { l, t: `${RED[l[0]][1]}: ${l.slice(1).map(x => RED[x][1]).join(', ')}` } : { l: ['i', 'r', 'a', 'c'], t: 'Internet: RT-01, SW-01, Oficinas' }; desde = reloj;
      if (pausa) boton.onclick();
    };
    seguir();
  }
  return { iniciar };
})();

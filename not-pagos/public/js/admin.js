(function () {
  const TOKEN_KEY = 'np_admin_token';

  const vistaLogin = document.getElementById('vista-login');
  const vistaDashboard = document.getElementById('vista-dashboard');
  const formLogin = document.getElementById('form-login');
  const loginMensaje = document.getElementById('login-mensaje');
  const btnLogin = document.getElementById('btn-login');
  const btnSalir = document.getElementById('btn-salir');
  const tabs = document.querySelectorAll('.tab');
  const tabla = document.getElementById('tabla-pagos');
  const dashboardMensaje = document.getElementById('dashboard-mensaje');
  const vacioMensaje = document.getElementById('vacio-mensaje');

  let estadoActual = '';

  function getToken() { return sessionStorage.getItem(TOKEN_KEY); }
  function setToken(t) { sessionStorage.setItem(TOKEN_KEY, t); }
  function clearToken() { sessionStorage.removeItem(TOKEN_KEY); }

  function mostrarDashboard() {
    vistaLogin.hidden = true;
    vistaDashboard.hidden = false;
    cargarPagos();
  }

  function mostrarLogin(mensaje) {
    vistaDashboard.hidden = true;
    vistaLogin.hidden = false;
    if (mensaje) {
      loginMensaje.textContent = mensaje;
      loginMensaje.dataset.tipo = 'error';
    }
  }

  const formatoMoneda = new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' });
  const formatoFecha = (iso) => {
    if (!iso) return '—';
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  };

  function filaHtml(pago) {
    const badgeClase = `badge badge--${pago.estado}`;
    const comprobante = pago.comprobante_signed_url
      ? `<a href="${pago.comprobante_signed_url}" target="_blank" rel="noopener">Ver</a>`
      : '—';

    const acciones = pago.estado === 'pendiente'
      ? `
        <div class="row-actions">
          <button data-accion="confirmado" data-id="${pago.id}">Confirmar</button>
          <button data-accion="rechazado" data-id="${pago.id}">Rechazar</button>
        </div>`
      : `
        <div class="row-actions">
          <button data-accion="pendiente" data-id="${pago.id}">Reabrir</button>
        </div>`;

    return `
      <tr>
        <td>${pago.nombre}${pago.telefono ? `<br><span class="hint">${pago.telefono}</span>` : ''}</td>
        <td>${pago.banco}</td>
        <td>${formatoMoneda.format(pago.monto)}</td>
        <td>${formatoFecha(pago.fecha_pago)}</td>
        <td>${pago.referencia || '—'}</td>
        <td>${comprobante}</td>
        <td><span class="${badgeClase}">${pago.estado}</span></td>
        <td>${acciones}</td>
      </tr>
    `;
  }

  async function cargarPagos() {
    dashboardMensaje.textContent = '';
    try {
      const url = estadoActual ? `/api/admin/payments?estado=${estadoActual}` : '/api/admin/payments';
      const resp = await fetch(url, { headers: { Authorization: `Bearer ${getToken()}` } });

      if (resp.status === 401) {
        clearToken();
        return mostrarLogin('Tu sesión expiró. Entra de nuevo.');
      }
      const cuerpo = await resp.json();
      if (!resp.ok) throw new Error(cuerpo.error || 'No se pudo cargar el listado.');

      const pagos = cuerpo.data || [];
      tabla.innerHTML = pagos.map(filaHtml).join('');
      vacioMensaje.hidden = pagos.length > 0;
    } catch (err) {
      dashboardMensaje.textContent = err.message;
      dashboardMensaje.dataset.tipo = 'error';
    }
  }

  formLogin.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    loginMensaje.textContent = '';
    btnLogin.disabled = true;
    btnLogin.textContent = 'Entrando…';

    try {
      const password = document.getElementById('password').value;
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const cuerpo = await resp.json();
      if (!resp.ok) throw new Error(cuerpo.error || 'No se pudo entrar.');

      setToken(cuerpo.token);
      formLogin.reset();
      mostrarDashboard();
    } catch (err) {
      loginMensaje.textContent = err.message;
      loginMensaje.dataset.tipo = 'error';
    } finally {
      btnLogin.disabled = false;
      btnLogin.textContent = 'Entrar';
    }
  });

  btnSalir.addEventListener('click', () => {
    clearToken();
    mostrarLogin();
  });

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', 'false'));
      tab.setAttribute('aria-selected', 'true');
      estadoActual = tab.dataset.estado;
      cargarPagos();
    });
  });

  tabla.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('button[data-accion]');
    if (!btn) return;
    btn.disabled = true;
    try {
      const resp = await fetch(`/api/admin/payments/${btn.dataset.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ estado: btn.dataset.accion }),
      });
      if (resp.status === 401) {
        clearToken();
        return mostrarLogin('Tu sesión expiró. Entra de nuevo.');
      }
      const cuerpo = await resp.json();
      if (!resp.ok) throw new Error(cuerpo.error || 'No se pudo actualizar.');
      cargarPagos();
    } catch (err) {
      dashboardMensaje.textContent = err.message;
      dashboardMensaje.dataset.tipo = 'error';
      btn.disabled = false;
    }
  });

  // Al cargar: si ya hay token, intenta ir directo al dashboard.
  if (getToken()) {
    mostrarDashboard();
  }
})();

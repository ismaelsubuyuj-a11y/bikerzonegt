(function () {
  const cfg = window.APP_CONFIG;

  document.getElementById('brand-name').textContent = cfg.empresa;
  document.getElementById('footer-contacto').textContent =
    `${cfg.contacto.telefono} · ${cfg.contacto.correo}`;

  // --- Cuentas ---
  const lista = document.getElementById('cuentas-lista');
  const selectBanco = document.getElementById('banco');

  cfg.cuentas.forEach((cuenta) => {
    const card = document.createElement('article');
    card.className = 'account-card';
    card.style.borderLeft = `3px solid ${cuenta.color}`;
    card.innerHTML = `
      <div class="account-card__bank">
        <span class="account-card__name">${cuenta.etiqueta}</span>
        <button type="button" class="copy-btn" data-numero="${cuenta.numero}">Copiar</button>
      </div>
      <p class="account-card__type">${cuenta.tipo}</p>
      <p class="account-card__number">${cuenta.numero}</p>
      <p class="account-card__holder">${cuenta.titular}</p>
    `;
    lista.appendChild(card);

    const opcion = document.createElement('option');
    opcion.value = cuenta.banco;
    opcion.textContent = cuenta.etiqueta;
    selectBanco.appendChild(opcion);
  });

  lista.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('.copy-btn');
    if (!btn) return;
    try {
      await navigator.clipboard.writeText(btn.dataset.numero);
      const textoOriginal = btn.textContent;
      btn.textContent = 'Copiado';
      btn.dataset.copied = 'true';
      setTimeout(() => {
        btn.textContent = textoOriginal;
        btn.dataset.copied = 'false';
      }, 1600);
    } catch (err) {
      console.error('No se pudo copiar', err);
    }
  });

  // --- Archivo seleccionado ---
  const inputArchivo = document.getElementById('comprobante');
  const nombreArchivo = document.getElementById('archivo-nombre');
  inputArchivo.addEventListener('change', () => {
    nombreArchivo.textContent = inputArchivo.files[0] ? inputArchivo.files[0].name : '';
  });

  // --- Envío del formulario ---
  const form = document.getElementById('form-pago');
  const btnEnviar = document.getElementById('btn-enviar');
  const mensaje = document.getElementById('form-mensaje');

  function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.dataset.tipo = tipo;
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    mostrarMensaje('', '');
    btnEnviar.disabled = true;
    btnEnviar.textContent = 'Enviando…';

    try {
      const datos = new FormData(form);
      const resp = await fetch('/api/payments', { method: 'POST', body: datos });
      const cuerpo = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        throw new Error(cuerpo.error || 'No se pudo enviar el reporte.');
      }

      mostrarMensaje(cuerpo.mensaje || 'Reporte recibido. Gracias.', 'ok');
      form.reset();
      nombreArchivo.textContent = '';
    } catch (err) {
      mostrarMensaje(err.message, 'error');
    } finally {
      btnEnviar.disabled = false;
      btnEnviar.textContent = 'Reportar pago';
    }
  });
})();

/**
 * Conectate — Configuración Central de Datos y Lógica de Interacción
 * 100% autocontenido, sin librerías ni peticiones externas.
 * Funciona incluso sobre HTTP plano (Web Proxy de MikroTik) gracias al fallback de portapapeles.
 */
(function () {
  "use strict";

  /* =========================================================================
     1. CONFIGURACIÓN EDITABLE (Cambia aquí WhatsApp, teléfonos y cuentas)
     ========================================================================= */
  var CONECTATE_CONFIG = {
    empresa: "Conectate",
    eslogan: "¡Innovación que te conecta!",
    whatsapp: {
      codigoPais: "502",
      numeroVisible: "5646-6948",
      numeroLimpio: "56466948",
      mensajeBoleta: "Hola Conectate, adjunto mi comprobante de pago para reactivar mi servicio de internet. Nombre del titular / dirección: "
    },
    telefonos: {
      oficina: "6646-9842",
      soporte: "5646-6948"
    },
    cuentasBancarias: [
      {
        id: "banrural",
        banco: "Banrural",
        colorBarra: "#007A33",
        tipo: "Monetaria",
        numero: "3000-00000-0",
        titular: "Conectate / Administración"
      },
      {
        id: "bi",
        banco: "Banco Industrial",
        colorBarra: "#003876",
        tipo: "Monetaria",
        numero: "000-000000-0",
        titular: "Conectate / Administración"
      },
      {
        id: "bam",
        banco: "BAM",
        colorBarra: "#E11D48",
        tipo: "Monetaria",
        numero: "30-0000000-0",
        titular: "Conectate / Administración"
      }
    ]
  };

  /* =========================================================================
     2. UTILIDAD DE COPIADO UNIVERSAL (Soporta HTTP de Web Proxy + HTTPS)
     ========================================================================= */
  function copyTextUniversal(text) {
    return new Promise(function (resolve, reject) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(resolve).catch(function () {
          fallbackExecCopy(text, resolve, reject);
        });
      } else {
        fallbackExecCopy(text, resolve, reject);
      }
    });
  }

  function fallbackExecCopy(text, resolve, reject) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) {
        resolve();
      } else {
        reject(new Error("Copy failed"));
      }
    } catch (err) {
      reject(err);
    }
  }

  /* =========================================================================
     3. NOTIFICACIÓN ACCESIBLE (ARIA-LIVE TOAST)
     ========================================================================= */
  var toastTimer = null;
  function showToast(msg) {
    var toast = document.getElementById("live-toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  /* =========================================================================
     4. RENDERIZADO SEGURO DE CUENTAS Y ENLACES
     ========================================================================= */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function iconCopySvg() {
    return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1.6" stroke="currentColor" stroke-width="1.4"/>' +
      '<path d="M10.8 3.2H3.8C2.9 3.2 2.2 3.9 2.2 4.8V11.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '</svg>';
  }

  function iconCheckSvg() {
    return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M3 8.4L6.3 11.7L13.2 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';
  }

  function renderPortal() {
    // 1. WhatsApp principal y número grande
    var waFull = CONECTATE_CONFIG.whatsapp.codigoPais + CONECTATE_CONFIG.whatsapp.numeroLimpio;
    var waHref = "https://wa.me/" + waFull + "?text=" + encodeURIComponent(CONECTATE_CONFIG.whatsapp.mensajeBoleta);

    var waBtn = document.getElementById("btn-wa-boleta");
    if (waBtn) {
      waBtn.setAttribute("href", waHref);
    }

    var waDisplay = document.getElementById("wa-number-display");
    if (waDisplay) {
      waDisplay.textContent = "+502 " + CONECTATE_CONFIG.whatsapp.numeroVisible;
    }

    var btnCopyWa = document.getElementById("btn-copy-wa");
    if (btnCopyWa) {
      btnCopyWa.setAttribute("data-copy-raw", CONECTATE_CONFIG.whatsapp.numeroLimpio);
      btnCopyWa.setAttribute("data-copy-label", "Número de WhatsApp");
    }

    // 2. Teléfonos secundarios
    var elOficina = document.getElementById("tel-oficina");
    if (elOficina) {
      elOficina.textContent = CONECTATE_CONFIG.telefonos.oficina;
      elOficina.setAttribute("href", "tel:+502" + CONECTATE_CONFIG.telefonos.oficina.replace(/[^0-9]/g, ""));
    }

    var elSoporte = document.getElementById("tel-soporte");
    if (elSoporte) {
      elSoporte.textContent = CONECTATE_CONFIG.telefonos.soporte;
      elSoporte.setAttribute("href", "tel:+502" + CONECTATE_CONFIG.telefonos.soporte.replace(/[^0-9]/g, ""));
    }

    // 3. Cuentas bancarias
    var bankContainer = document.getElementById("bank-accounts-list");
    if (bankContainer) {
      var html = "";
      for (var i = 0; i < CONECTATE_CONFIG.cuentasBancarias.length; i++) {
        var c = CONECTATE_CONFIG.cuentasBancarias[i];
        var soloDigitos = c.numero.replace(/[^0-9]/g, "");
        html +=
          '<article class="bank-card" aria-label="Cuenta ' + escapeHtml(c.banco) + '">' +
            '<div class="bank-top">' +
              '<div class="bank-identity">' +
                '<span class="bank-badge" style="background-color:' + escapeHtml(c.colorBarra) + ';" aria-hidden="true"></span>' +
                '<span class="bank-name">' + escapeHtml(c.banco) + '</span>' +
              '</div>' +
              '<span class="account-type">' + escapeHtml(c.tipo) + '</span>' +
            '</div>' +
            '<div class="account-number-box">' +
              '<span class="account-number">' + escapeHtml(c.numero) + '</span>' +
              '<button type="button" class="btn-copy" ' +
                'data-copy-raw="' + escapeHtml(soloDigitos) + '" ' +
                'data-copy-formatted="' + escapeHtml(c.numero) + '" ' +
                'data-copy-label="Cuenta ' + escapeHtml(c.banco) + '" ' +
                'aria-label="Copiar número de cuenta de ' + escapeHtml(c.banco) + '">' +
                iconCopySvg() +
                '<span class="copy-btn-text">Copiar cuenta</span>' +
              '</button>' +
            '</div>' +
            '<div class="account-holder">' +
              '<span>Titular: <strong>' + escapeHtml(c.titular) + '</strong></span>' +
            '</div>' +
          '</article>';
      }
      bankContainer.innerHTML = html;
    }

    // 4. Delegación de clic para botones de copiar
    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-copy-raw]");
      if (!btn) return;

      var rawValue = btn.getAttribute("data-copy-raw") || "";
      var label = btn.getAttribute("data-copy-label") || "Dato";
      var textSpan = btn.querySelector(".copy-btn-text");
      var originalHtml = btn.innerHTML;

      copyTextUniversal(rawValue).then(function () {
        btn.classList.add("is-copied");
        if (textSpan) {
          btn.innerHTML = iconCheckSvg() + '<span class="copy-btn-text">¡Copiado!</span>';
        } else {
          btn.textContent = "¡Número copiado!";
        }
        showToast(label + " copiado al portapapeles (" + rawValue + ")");

        setTimeout(function () {
          btn.classList.remove("is-copied");
          btn.innerHTML = originalHtml;
        }, 2000);
      }).catch(function () {
        showToast("Mantén presionado el número para copiarlo: " + rawValue);
      });
    });

    // Año automático en el pie de página
    var yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderPortal);
  } else {
    renderPortal();
  }
})();

# Portal de Aviso por Saldo Pendiente — Conectate (`redir_clientes`)

Portal web 100 % autocontenido diseñado bajo **Microsoft Fluent 2 Design System** y **Microsoft Web Development & Accessibility Fundamentals** para redirigir clientes suspendidos mediante **Web Proxy de MikroTik**.

## Estructura del Proyecto

```text
redir_clientes/
├── index.html                  # Portal principal modular (SVG oficial inline, HTML5 semántico)
├── css/
│   └── fluent-portal.css       # Tokens Fluent 2, escala tipográfica nativa, mobile-first, WCAG AA
├── js/
│   └── portal.js               # Configuración editable de cuentas/WhatsApp + copiado universal HTTP/HTTPS
├── assets/
│   └── logo_oficial.svg        # Copia íntegra de tu logo oficial de Conectate
├── dist/
│   └── aviso_corte_unico.html  # Versión compilada en 1 SOLO ARCHIVO HTML (0 peticiones adicionales)
└── README.md                   # Guía rápida de edición y despliegue en MikroTik Web Proxy
```

## Cómo personalizar tus números de cuenta bancaria

Abre `js/portal.js` y edita el bloque superior `CONECTATE_CONFIG`:

```js
cuentasBancarias: [
  {
    id: "banrural",
    banco: "Banrural",
    colorBarra: "#007A33",
    tipo: "Monetaria",
    numero: "3000-00000-0", // <-- Coloca aquí tu cuenta real
    titular: "Conectate / Administración"
  },
  // Puedes agregar o quitar bancos fácilmente
]
```

*(Si usas `dist/aviso_corte_unico.html`, edita ese mismo objeto al final del archivo o vuelve a generarlo).*

## Características Técnicas para Corte en MikroTik (Walled Garden / DNS / Web Proxy)

1. **Cero dependencias externas:** Sin Google Fonts, sin Bootstrap/Tailwind por CDN ni íconos remotos. Carga en `< 15 ms` incluso cuando el cliente tiene bloqueado todo el tráfico hacia internet excepto tu servidor/dominio.
2. **Copiado compatible con HTTP sin SSL:** Cuando MikroTik intercepta o redirige por HTTP plano (`http://...`), `navigator.clipboard` suele bloquearse en navegadores móviles; `portal.js` incluye fallback automático para que **Copiar cuenta** y **Copiar número** funcionen siempre.
3. **Orientado a celular sin salida Wi-Fi:** Muestra el número **+502 5646-6948** en tipografía monoespaciada grande e indica claramente cambiar a datos móviles si desea abrir WhatsApp o su banca en línea desde el teléfono.

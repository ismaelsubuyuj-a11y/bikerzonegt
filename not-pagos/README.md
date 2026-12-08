# Notificación de pago — BAC / Banco Industrial

Página pública para que tus clientes vean las cuentas de pago (BAC y BI) y
reporten su comprobante, más un panel administrativo para confirmar o
rechazar cada pago reportado.

## Estructura

```
notificacion-pago/
  server.js              Servidor Express (API + sirve el frontend)
  src/
    db.js                 Cliente de Supabase
    auth.js                Login y verificación del admin (JWT)
    routes/payments.js    POST /api/payments  (reportar pago + subir comprobante)
    routes/admin.js       POST /api/admin/login, GET/PATCH /api/admin/payments
  public/
    index.html             Página pública
    admin.html              Panel admin
    css/, js/
  sql/schema.sql          Tabla "payments" para Supabase
```

## 1. Configurar Supabase (base de datos + almacenamiento de comprobantes)

1. Crea un proyecto gratis en https://supabase.com
2. Ve a **SQL Editor** y ejecuta el contenido de `sql/schema.sql`.
3. Ve a **Storage** → crea un bucket llamado `comprobantes` (puede ser privado;
   el backend genera enlaces temporales para verlos desde el panel).
4. Ve a **Project Settings → API** y copia:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (¡nunca la publiques en el frontend!)

## 2. Variables de entorno

Copia `.env.example` a `.env` y completa los valores. Para generar el hash
de la clave del admin (recomendado en producción):

```bash
node -e "console.log(require('bcryptjs').hashSync('tu-clave-segura', 10))"
```

Pega el resultado en `ADMIN_PASSWORD_HASH` y deja `ADMIN_PASSWORD` vacío.

## 3. Correr en tu máquina (opcional, para probar)

```bash
npm install
npm run dev
# abre http://localhost:3000
```

## 4. Edita los datos de tu empresa y cuentas

Abre `public/js/config.js` y cambia nombre de empresa, teléfono, correo y
los números/titulares de las cuentas BAC y BI.

## 5. Publicarlo sin dejar una PC encendida

Tienes el dominio y vas a subir el código a GitHub — esto es justo lo que
necesitas, no hace falta ninguna computadora prendida:

1. **Sube este proyecto a un repositorio de GitHub.**
2. **Backend + frontend juntos, en un solo servicio:** como `server.js` ya
   sirve también los archivos de `public/`, puedes desplegar *todo* el
   proyecto como un único servicio web en **Render** (tiene plan gratuito) o
   **Railway**:
   - "New Web Service" → conecta tu repo de GitHub.
   - Build command: `npm install`
   - Start command: `npm start`
   - Agrega las variables de entorno del paso 2 en el panel del servicio.
   - Cada `git push` vuelve a desplegar automáticamente.
3. **Base de datos y comprobantes:** ya quedan en Supabase (gratis, en la
   nube), así que tampoco dependen de tu computadora.
4. **Conectar tu dominio:** en Render/Railway agrega tu dominio como
   "Custom Domain" y crea el registro CNAME que te indiquen en tu proveedor
   de DNS (GoDaddy, Namecheap, etc.). El certificado HTTPS se genera solo.

Con esto, la página y el panel quedan funcionando 24/7 sin que dependan de
ningún equipo tuyo encendido.

## Notas de seguridad

- El panel admin usa una sola clave (JWT de 8 horas). Si más de una persona
  va a confirmar pagos, conviene mover esto a usuarios individuales más
  adelante.
- Los comprobantes se guardan en un bucket privado; el panel genera enlaces
  firmados válidos por 1 hora, así no quedan públicos en internet.
- Cambia `ADMIN_PASSWORD_HASH` y `JWT_SECRET` antes de publicar — no uses
  los valores de ejemplo.

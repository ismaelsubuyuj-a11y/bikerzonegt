const { createClient } = require('@supabase/supabase-js');

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    '[aviso] Faltan SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY en el entorno. ' +
    'El servidor arrancara, pero las rutas que usan la base de datos fallaran.'
  );
}

const supabase = createClient(
  SUPABASE_URL || 'http://localhost',
  SUPABASE_SERVICE_ROLE_KEY || 'placeholder',
  { auth: { persistSession: false } }
);

const BUCKET = process.env.SUPABASE_BUCKET || 'comprobantes';

module.exports = { supabase, BUCKET };

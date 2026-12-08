const express = require('express');
const { supabase, BUCKET } = require('../db');
const { verifyPassword, issueToken, requireAdmin } = require('../auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: 'Ingresa la clave.' });
  }

  const ok = await verifyPassword(password);
  if (!ok) {
    return res.status(401).json({ error: 'Clave incorrecta.' });
  }

  return res.json({ token: issueToken() });
});

router.get('/payments', requireAdmin, async (req, res) => {
  const estado = typeof req.query.estado === 'string' ? req.query.estado : null;

  let query = supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (estado && ['pendiente', 'confirmado', 'rechazado'].includes(estado)) {
    query = query.eq('estado', estado);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error listando pagos:', error);
    return res.status(502).json({ error: 'No se pudo cargar el listado.' });
  }

  // Convertir cada ruta de comprobante en una URL firmada temporal (1 hora).
  const conUrls = await Promise.all(
    (data || []).map(async (pago) => {
      if (!pago.comprobante_url) return { ...pago, comprobante_signed_url: null };
      const { data: firmada } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(pago.comprobante_url, 60 * 60);
      return { ...pago, comprobante_signed_url: firmada?.signedUrl || null };
    })
  );

  return res.json({ data: conUrls });
});

router.patch('/payments/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { estado, nota_admin } = req.body;

  if (!['pendiente', 'confirmado', 'rechazado'].includes(estado)) {
    return res.status(400).json({ error: 'Estado invalido.' });
  }

  const { data, error } = await supabase
    .from('payments')
    .update({ estado, nota_admin: nota_admin ?? null })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error actualizando pago:', error);
    return res.status(502).json({ error: 'No se pudo actualizar el registro.' });
  }

  return res.json({ data });
});

module.exports = router;

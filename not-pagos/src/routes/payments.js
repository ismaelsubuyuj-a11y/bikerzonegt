const express = require('express');
const multer = require('multer');
const { randomUUID } = require('crypto');
const { supabase, BUCKET } = require('../db');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
  fileFilter(req, file, cb) {
    const permitidos = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!permitidos.includes(file.mimetype)) {
      return cb(new Error('Formato no permitido. Usa JPG, PNG, WEBP o PDF.'));
    }
    cb(null, true);
  },
});

const BANCOS_VALIDOS = ['BAC', 'BI'];

router.post('/', upload.single('comprobante'), async (req, res) => {
  try {
    const { nombre, telefono, banco, monto, fecha_pago, referencia } = req.body;

    if (!nombre || !banco || !monto || !fecha_pago) {
      return res.status(400).json({
        error: 'Completa nombre, banco, monto y fecha de pago.',
      });
    }
    if (!BANCOS_VALIDOS.includes(banco)) {
      return res.status(400).json({ error: 'Banco invalido.' });
    }
    const montoNumero = Number(monto);
    if (!Number.isFinite(montoNumero) || montoNumero <= 0) {
      return res.status(400).json({ error: 'El monto debe ser un numero mayor a 0.' });
    }

    let comprobante_url = null;

    if (req.file) {
      const extension = (req.file.originalname.split('.').pop() || 'bin').toLowerCase();
      const ruta = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(ruta, req.file.buffer, { contentType: req.file.mimetype });

      if (uploadError) {
        console.error('Error subiendo comprobante:', uploadError);
        return res.status(502).json({ error: 'No se pudo guardar el comprobante. Intenta de nuevo.' });
      }
      comprobante_url = ruta;
    }

    const { data, error } = await supabase
      .from('payments')
      .insert({
        nombre,
        telefono: telefono || null,
        banco,
        monto: montoNumero,
        fecha_pago,
        referencia: referencia || null,
        comprobante_url,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error guardando el pago:', error);
      return res.status(502).json({ error: 'No se pudo registrar el pago. Intenta de nuevo.' });
    }

    return res.status(201).json({
      ok: true,
      id: data.id,
      mensaje: 'Reporte recibido. Confirmaremos tu pago en las proximas horas.',
    });
  } catch (err) {
    console.error('Error inesperado en /api/payments:', err);
    return res.status(500).json({ error: 'Error inesperado del servidor.' });
  }
});

module.exports = router;

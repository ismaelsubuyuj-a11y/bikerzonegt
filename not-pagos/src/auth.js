const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-cambia-esto';
const TOKEN_TTL = '8h';

async function verifyPassword(candidate) {
  const { ADMIN_PASSWORD_HASH, ADMIN_PASSWORD } = process.env;

  if (ADMIN_PASSWORD_HASH) {
    return bcrypt.compare(candidate, ADMIN_PASSWORD_HASH);
  }
  if (ADMIN_PASSWORD) {
    return candidate === ADMIN_PASSWORD;
  }
  // Sin clave configurada: no se permite el acceso.
  return false;
}

function issueToken() {
  return jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const [, token] = header.split(' ');

  if (!token) {
    return res.status(401).json({ error: 'Falta el token de acceso.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.role !== 'admin') throw new Error('rol invalido');
    req.admin = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Sesion invalida o expirada.' });
  }
}

module.exports = { verifyPassword, issueToken, requireAdmin };

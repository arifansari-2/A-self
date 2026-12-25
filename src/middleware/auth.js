const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'aself_craft_dev_secret_key_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function extractToken(req, cookieName = 'aself_token') {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  return null;
}

function getOrCreateSessionId(req, res) {
  let sid = req.headers['x-session-id'] || (req.cookies && req.cookies.aself_sid);
  if (!sid) {
    sid = crypto.randomUUID();
    if (res) {
      res.cookie('aself_sid', sid, {
        httpOnly: false,
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 * 1000
      });
    }
  }
  return sid;
}

function optionalUserAuth(req, _res, next) {
  const token = extractToken(req, 'aself_token');
  if (token) {
    try {
      const decoded = verifyToken(token);
      if (decoded.type === 'user') {
        req.user = decoded;
      }
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
}

function requireUserAuth(req, res, next) {
  const token = extractToken(req, 'aself_token');
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  try {
    const decoded = verifyToken(token);
    if (decoded.type !== 'user') {
      return res.status(403).json({ error: 'Customer account required.' });
    }
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

function requireAdminAuth(req, res, next) {
  const token = extractToken(req, 'aself_admin_token');
  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  try {
    const decoded = verifyToken(token);
    if (decoded.type !== 'admin') {
      return res.status(403).json({ error: 'Admin privileges required.' });
    }
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Admin session expired or invalid.' });
  }
}

module.exports = {
  signToken,
  verifyToken,
  getOrCreateSessionId,
  optionalUserAuth,
  requireUserAuth,
  requireAdminAuth
};

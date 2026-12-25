const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, getOrCreateSessionId } = require('../middleware/auth');

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

async function mergeGuestCartToUser(sessionId, userId) {
  if (!sessionId || !userId) return;
  await db.run(
    'UPDATE cart_items SET user_id = ? WHERE session_id = ? AND user_id IS NULL',
    [userId, sessionId]
  );
  await db.run(
    'UPDATE custom_designs SET user_id = ? WHERE session_id = ? AND user_id IS NULL',
    [userId, sessionId]
  );
}

exports.register = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const phone = String(req.body.phone || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await db.run(
    'INSERT INTO users (name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, phone]
  );

  const userId = result.lastInsertRowid;
  const sid = getOrCreateSessionId(req, res);
  await mergeGuestCartToUser(sid, userId);

  const token = signToken({ id: userId, email, name, type: 'user' });
  res.cookie('aself_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.status(201).json({
    token,
    user: { id: userId, name, email, phone, address: '' }
  });
};

exports.login = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const sid = getOrCreateSessionId(req, res);
  await mergeGuestCartToUser(sid, user.id);

  const token = signToken({ id: user.id, email: user.email, name: user.name, type: 'user' });
  res.cookie('aself_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.address || '',
      created_at: user.created_at
    }
  });
};

exports.logout = async (_req, res) => {
  res.clearCookie('aself_token');
  res.json({ message: 'Logged out successfully.' });
};

exports.getProfile = async (req, res) => {
  const user = await db.get(
    'SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({ user });
};

exports.updateProfile = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }

  await db.run(
    'UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?',
    [name, phone, address, req.user.id]
  );

  const user = await db.get(
    'SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  res.json({ user, message: 'Profile updated successfully.' });
};

exports.adminLogin = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Admin email and password are required.' });
  }

  const admin = await db.get('SELECT * FROM admins WHERE email = ?', [email]);
  if (!admin) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const token = signToken({
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    type: 'admin'
  });

  res.cookie('aself_admin_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role
    }
  });
};

exports.adminLogout = async (_req, res) => {
  res.clearCookie('aself_admin_token');
  res.json({ message: 'Admin logged out.' });
};

exports.getAdminProfile = async (req, res) => {
  const admin = await db.get(
    'SELECT id, name, email, role, created_at FROM admins WHERE id = ?',
    [req.admin.id]
  );
  if (!admin) {
    return res.status(404).json({ error: 'Admin not found.' });
  }
  res.json({ admin });
};

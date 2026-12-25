const db = require('../db');
const { saveImageBuffer } = require('../utils/storage');

exports.submitContact = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const subject = String(req.body.subject || 'General Inquiry').trim();
  const message = String(req.body.message || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (message.length < 10) {
    return res.status(400).json({ error: 'Message must be at least 10 characters.' });
  }

  await db.run(
    'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
    [name, email, subject, message]
  );

  res.status(201).json({ message: 'Thank you for reaching out. Our studio team will reply within 24 hours.' });
};

exports.subscribeNewsletter = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const existing = await db.get('SELECT id FROM newsletter_subscribers WHERE email = ?', [email]);
  if (existing) {
    return res.json({ message: 'You are already subscribed to Aself-Craft updates.' });
  }

  await db.run('INSERT INTO newsletter_subscribers (email) VALUES (?)', [email]);
  res.status(201).json({ message: 'Welcome to Aself-Craft! Enjoy 10% off your first custom tee.' });
};

exports.uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided.' });
  }
  const url = await saveImageBuffer(req.file.buffer, req.file.mimetype, 'aself-craft/uploads');
  res.status(201).json({ url });
};

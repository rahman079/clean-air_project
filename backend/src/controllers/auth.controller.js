const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { signToken } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, wardId } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'name, email and password are required' });
  }

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }

  // citizens self-register; officer/admin creation should go through the admin API in production
  const safeRole = role === 'officer' || role === 'admin' ? 'citizen' : (role || 'citizen');

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, phone, role, ward_id) VALUES (?, ?, ?, ?, ?, ?)',
    [name, email, passwordHash, phone || null, safeRole, wardId || null]
  );

  const token = signToken({ id: result.insertId, role: safeRole, wardId: wardId || null });
  res.status(201).json({
    success: true,
    data: { token, user: { id: result.insertId, name, email, role: safeRole } }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'email and password are required' });
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
  if (!rows.length) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const user = rows[0];
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const token = signToken({ id: user.id, role: user.role, wardId: user.ward_id });
  res.json({
    success: true,
    data: {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, wardId: user.ward_id }
    }
  });
});

const me = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, email, phone, role, ward_id, avatar_url, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: rows[0] });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatarUrl } = req.body;
  await pool.query(
    'UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), avatar_url = COALESCE(?, avatar_url) WHERE id = ?',
    [name, phone, avatarUrl, req.user.id]
  );
  res.json({ success: true, message: 'Profile updated' });
});

module.exports = { register, login, me, updateProfile };

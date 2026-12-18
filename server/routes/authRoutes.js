const express = require('express');
const router = express.Router();
const User = require('../models/User');
const {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  requireRole,
} = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.active) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated by an administrator.',
      });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Role mismatch: this account is registered as "${user.role}", not "${role}".`,
      });
    }

    const token = signToken({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// POST /api/auth/register (self-service for Donor/Recipient, or Admin creating any role)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const requestedRole = role || 'Donor';

    if (!['Donor', 'Recipient'].includes(requestedRole)) {
      return res.status(403).json({
        success: false,
        message: 'Self-registration is only allowed for Donor or Recipient roles.',
      });
    }

    const existing = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      passwordHash: hashPassword(password),
      role: requestedRole,
    });

    const token = signToken({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// GET /api/auth/users (Admin only)
router.get('/users', requireAuth, requireRole('Admin'), async (req, res) => {
  try {
    const users = await User.find({}, '-passwordHash').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/users (Admin creating Staff/Doctor/Admin accounts)
router.post('/users', requireAuth, requireRole('Admin'), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existing = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      passwordHash: hashPassword(password),
      role,
    });

    res.status(201).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PATCH /api/auth/users/:id (Admin toggling active state or changing role)
router.patch('/users/:id', requireAuth, requireRole('Admin'), async (req, res) => {
  try {
    if (req.params.id === req.user.id && req.body.active === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own Admin account.',
      });
    }

    const updates = {};
    if (req.body.role !== undefined) updates.role = req.body.role;
    if (req.body.active !== undefined) updates.active = Boolean(req.body.active);

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true, select: '-passwordHash' }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;

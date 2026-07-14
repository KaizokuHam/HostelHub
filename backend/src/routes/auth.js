import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import { authenticate, JWT_SECRET } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();

// ---------------------------------------------------------------------------
// POST /api/auth/login — Authenticate admin and return JWT
// ---------------------------------------------------------------------------
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required.' });
    }

    const admin = await prisma.admin.findUnique({ where: { username } });

    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (!admin.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact the owner.' });
    }

    const validPassword = await bcrypt.compare(password, admin.passwordHash);

    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    // Update last login
    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLogin: new Date() }
    });

    // Generate JWT valid for 24 hours
    const token = jwt.sign(
      { id: admin.id, username: admin.username, role: admin.role, fullName: admin.fullName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        admin: { id: admin.id, username: admin.username, role: admin.role, fullName: admin.fullName },
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Login failed.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/auth/me — Get current admin info (requires auth)
// ---------------------------------------------------------------------------
router.get('/me', authenticate, async (req, res) => {
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: req.admin.id },
      select: { id: true, username: true, role: true, fullName: true, createdAt: true },
    });

    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found.' });
    }

    res.json({ success: true, message: 'Admin info fetched', data: admin });
  } catch (error) {
    logger.error('Get admin error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch admin info.' });
  }
});

export default router;

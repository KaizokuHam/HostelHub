import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();

// All notification routes require authentication
router.use(authenticate);

// GET /api/notifications
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    const unreadCount = await prisma.notification.count({ where: { isRead: false } });
    res.json({ success: true, data: notifications, unreadCount });
  } catch (error) {
    logger.error('Error fetching notifications:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch notifications.' });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.notification.update({
      where: { id: parseInt(id) },
      data: { isRead: true }
    });
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    logger.error('Error marking notification as read:', error);
    res.status(500).json({ success: false, message: 'Failed to mark as read.' });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true }
    });
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    logger.error('Error marking all as read:', error);
    res.status(500).json({ success: false, message: 'Failed to mark all as read.' });
  }
});

export default router;

import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();
router.use(authenticate);

// ---------------------------------------------------------------------------
// GET /api/search?q=query
// Global search across Students, Rooms, and Receipts
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.json({ success: true, data: { students: [], rooms: [], receipts: [] } });
    }

    const query = q.trim();
    const queryNum = parseInt(query);
    const isNum = !isNaN(queryNum);

    const [students, rooms, receipts] = await Promise.all([
      // Search Students
      prisma.student.findMany({
        where: {
          OR: [
            { name: { contains: query } },
            { mobile: { contains: query } },
            { fatherName: { contains: query } },
            { description: { contains: query } },
            { emergencyContact: { contains: query } },
            ...(isNum ? [{ id: queryNum }] : [])
          ]
        },
        take: 20,
        select: { id: true, name: true, mobile: true, active: true, room: { select: { roomNumber: true } } }
      }),
      // Search Rooms
      prisma.room.findMany({
        where: {
          OR: [
            { roomName: { contains: query } },
            { description: { contains: query } },
            ...(isNum ? [{ roomNumber: queryNum }] : [])
          ]
        },
        take: 10,
        select: { id: true, roomNumber: true, roomName: true, totalBeds: true }
      }),
      // Search Receipts and Payments
      prisma.paymentTransaction.findMany({
        where: {
          OR: [
            { receiptNumber: { contains: query } },
            { remarks: { contains: query } },
            { monthlyFee: { month: { contains: query } } },
            { monthlyFee: { studentName: { contains: query } } }
          ]
        },
        take: 20,
        include: { monthlyFee: { select: { studentName: true, month: true, year: true } } }
      })
    ]);

    res.json({
      success: true,
      data: {
        students,
        rooms,
        receipts
      }
    });
  } catch (error) {
    logger.error('Search error:', error);
    res.status(500).json({ success: false, message: 'Global search failed.' });
  }
});

export default router;

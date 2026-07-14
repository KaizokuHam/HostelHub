import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();
router.use(authenticate);
router.use(requireRole(['Owner', 'Manager', 'Accountant']));

// ---------------------------------------------------------------------------
// GET /api/reports/financial?year=2026
// Generates monthly breakdown of expected vs received revenue
// ---------------------------------------------------------------------------
router.get('/financial', async (req, res) => {
  try {
    const { year } = req.query;
    if (!year) return res.status(400).json({ success: false, message: 'Year is required' });
    const yearInt = parseInt(year);

    const fees = await prisma.monthlyFees.findMany({
      where: { year: yearInt }
    });

    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    const report = months.map(m => {
      const monthFees = fees.filter(f => f.month === m);
      const expected = monthFees.reduce((sum, f) => sum + (f.totalAmount || 0), 0);
      const received = monthFees.reduce((sum, f) => sum + (f.paymentReceived || 0), 0);
      return {
        month: m,
        expected,
        received,
        due: expected - received,
        studentsCount: monthFees.length
      };
    });

    res.json({ success: true, data: report });
  } catch (error) {
    logger.error('Reports financial error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate financial report.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/reports/occupancy
// Generates current occupancy statistics
// ---------------------------------------------------------------------------
router.get('/occupancy', async (req, res) => {
  try {
    const [totalBeds, occupiedBeds, totalRooms] = await Promise.all([
      prisma.bed.count(),
      prisma.bed.count({ where: { occupied: true } }),
      prisma.room.count()
    ]);

    res.json({
      success: true,
      data: {
        totalRooms,
        totalBeds,
        occupiedBeds,
        vacantBeds: totalBeds - occupiedBeds,
        occupancyRate: totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : 0
      }
    });
  } catch (error) {
    logger.error('Reports occupancy error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate occupancy report.' });
  }
});

export default router;

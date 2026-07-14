import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();

// ---------------------------------------------------------------------------
// GET /api/dashboard/stats — Summary statistics for the dashboard
// ---------------------------------------------------------------------------
router.get('/stats', authenticate, async (_req, res) => {
  try {
    const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
    const currentYear = new Date().getFullYear();

      const [totalRooms, totalBeds, occupiedBeds, activeStudents, pastStudents, feesAggregation] =
        await Promise.all([
          prisma.room.count(),
          prisma.bed.count(),
          prisma.bed.count({ where: { occupied: true } }),
          prisma.student.count({ where: { active: true } }),
          prisma.student.count({ where: { active: false } }),
          prisma.monthlyFees.aggregate({
            where: { month: currentMonth, year: currentYear },
            _sum: { totalAmount: true, paymentReceived: true }
          })
        ]);

      const expectedRevenue = feesAggregation._sum.totalAmount || 0;
      const receivedRevenue = feesAggregation._sum.paymentReceived || 0;
      const dueRevenue = expectedRevenue - receivedRevenue;

    const recentActivity = await prisma.timelineEvent.findMany({
      take: 10,
      orderBy: { timestamp: 'desc' },
      include: { student: { select: { name: true } }, room: { select: { roomNumber: true } } }
    });

    const recentAdmissions = await prisma.student.findMany({
      where: { active: true },
      take: 5,
      orderBy: { joiningDate: 'desc' },
      select: { id: true, name: true, admissionNumber: true, joiningDate: true, room: { select: { roomNumber: true } } }
    });

    const recentPayments = await prisma.paymentTransaction.findMany({
      take: 5,
      orderBy: { paymentDate: 'desc' },
      include: { monthlyFee: { select: { studentName: true, month: true, year: true } } }
    });
    
    // Historical trends
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const trendsData = await prisma.timelineEvent.findMany({
      where: {
        eventType: { in: ['ADMISSION', 'ARCHIVED'] },
        timestamp: { gte: sixMonthsAgo }
      },
      select: { eventType: true, timestamp: true }
    });

    const months = [];
    for(let i=5; i>=0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push({
        name: d.toLocaleString('en-US', { month: 'short' }),
        year: d.getFullYear(),
        monthNum: d.getMonth(),
        Admissions: 0,
        Exits: 0
      });
    }

    trendsData.forEach(event => {
      const evtMonth = event.timestamp.getMonth();
      const evtYear = event.timestamp.getFullYear();
      const match = months.find(m => m.monthNum === evtMonth && m.year === evtYear);
      if (match) {
        if (event.eventType === 'ADMISSION') match.Admissions++;
        if (event.eventType === 'ARCHIVED') match.Exits++;
      }
    });

    const trends = months.map(m => ({ name: m.name, Admissions: m.Admissions, Exits: m.Exits }));

    res.json({
      success: true,
      message: 'Dashboard stats fetched successfully',
      data: {
        totalRooms,
        totalBeds,
        occupiedBeds,
        vacantBeds: totalBeds - occupiedBeds,
        activeStudents,
        pastStudents,
        financial: {
          currentMonth,
          currentYear,
          expectedRevenue,
          receivedRevenue,
          dueRevenue
        },
        recentActivity,
        recentAdmissions,
        recentPayments,
        trends
      }
    });
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard statistics.' });
  }
});

export default router;

import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { start, end } = req.query; // ISO strings
    
    // Default to a 3-month window if not provided
    const startDate = start ? new Date(start) : new Date(new Date().setMonth(new Date().getMonth() - 1));
    const endDate = end ? new Date(end) : new Date(new Date().setMonth(new Date().getMonth() + 2));

    const events = [];

    // 1. Get Timeline events
    const timelines = await prisma.timelineEvent.findMany({
      where: {
        timestamp: { gte: startDate, lte: endDate }
      },
      include: { student: { select: { name: true } } }
    });

    timelines.forEach(t => {
      events.push({
        id: `timeline-${t.id}`,
        title: `${t.eventType}: ${t.student ? t.student.name : ('Room ' + (t.roomId || 'System'))}`,
        start: t.timestamp,
        end: t.timestamp,
        type: 'TIMELINE',
        allDay: true,
        resource: t
      });
    });

    // 2. Get Payments
    const payments = await prisma.paymentTransaction.findMany({
      where: {
        paymentDate: { gte: startDate, lte: endDate }
      },
      include: { monthlyFee: { include: { student: { select: { name: true } } } } }
    });

    payments.forEach(p => {
      events.push({
        id: `payment-${p.id}`,
        title: `Payment: ${p.monthlyFee?.student?.name || 'Unknown'} - ₹${p.amount}`,
        start: p.paymentDate,
        end: p.paymentDate,
        type: 'PAYMENT',
        allDay: true,
        resource: p
      });
    });

    // 3. Get Student joining/leaving
    const students = await prisma.student.findMany({
      where: {
        OR: [
          { joiningDate: { gte: startDate, lte: endDate } },
          { leavingDate: { gte: startDate, lte: endDate } }
        ]
      }
    });

    students.forEach(s => {
      if (s.joiningDate && s.joiningDate >= startDate && s.joiningDate <= endDate) {
        events.push({
          id: `join-${s.id}`,
          title: `Joined: ${s.name}`,
          start: s.joiningDate,
          end: s.joiningDate,
          type: 'JOIN',
          allDay: true,
          resource: s
        });
      }
      if (s.leavingDate && s.leavingDate >= startDate && s.leavingDate <= endDate) {
        events.push({
          id: `leave-${s.id}`,
          title: `Left: ${s.name}`,
          start: s.leavingDate,
          end: s.leavingDate,
          type: 'LEAVE',
          allDay: true,
          resource: s
        });
      }
    });

    res.json({ success: true, data: events });
  } catch (error) {
    logger.error('Calendar error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch calendar events.' });
  }
});

export default router;

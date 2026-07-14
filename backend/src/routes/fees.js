import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import logger from '../utils/logger.js';
import { logAudit } from '../utils/audit.js';
import {
  getMonthDateRange, 
  isStudentEligible, 
  calculateTotals, 
  createFeeSnapshot, 
  isMonthLocked 
} from '../utils/fees.js';

const router = Router();

// All fees routes require authentication
router.use(authenticate);

// ---------------------------------------------------------------------------
// GET /api/fees/lock?month=January&year=2026
// Returns the lock status of the given month/year.
// ---------------------------------------------------------------------------
router.get('/lock', async (req, res) => {
  try {
    const { month, year } = req.query;
    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'month and year query parameters are required.' });
    }
    const locked = await isMonthLocked(month, year);
    res.json({ success: true, message: 'Lock status fetched', data: { locked } });
  } catch (error) {
    logger.error('Lock GET error:', error);
    res.status(500).json({ success: false, message: 'Failed to check month lock status.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/fees/lock
// Sets the lock status of the given month/year.
// ---------------------------------------------------------------------------
router.post('/lock', async (req, res) => {
  try {
    const { month, year, locked, remarks } = req.body;
    if (!month || !year || locked === undefined) {
      return res.status(400).json({ success: false, message: 'month, year, and locked are required.' });
    }
    const yearInt = parseInt(year);
    const lock = await prisma.monthLock.upsert({
      where: {
        month_year: {
          month,
          year: yearInt,
        },
      },
      update: { 
        locked: !!locked,
        lockedBy: !!locked ? (req.admin?.username || 'system') : null,
        lockedAt: !!locked ? new Date() : null,
        remarks: remarks || null
      },
      create: {
        month,
        year: yearInt,
        locked: !!locked,
        lockedBy: !!locked ? (req.admin?.username || 'system') : null,
        lockedAt: !!locked ? new Date() : null,
        remarks: remarks || null
      },
    });
    res.json({ success: true, message: 'Lock status updated', data: lock });
  } catch (error) {
    logger.error('Lock POST error:', error);
    res.status(500).json({ success: false, message: 'Failed to update month lock status.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/fees?month=January&year=2026
// Returns fee records for the given month/year.
// If NO records exist yet (and the month is not locked), auto-generates one record
// per eligible student, then returns them.
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'month and year query parameters are required.' });
    }

    const yearInt = parseInt(year);

    // 1. Check if records already exist for this month
    let fees = await prisma.monthlyFees.findMany({
      where: { month, year: yearInt },
      orderBy: { studentName: 'asc' },
    });

    const locked = await isMonthLocked(month, yearInt);

    // 2. If no records exist and the month is not locked, auto-generate for all eligible students
    if (fees.length === 0 && !locked) {
      const { startOfMonth, endOfMonth } = getMonthDateRange(month, yearInt);
      
      const allStudents = await prisma.student.findMany({
        include: {
          room: { select: { roomNumber: true, roomName: true } },
          bed: { select: { bedId: true, bedLabel: true, monthlyCharge: true } },
        },
      });

      const eligibleStudents = allStudents.filter(s => isStudentEligible(s, startOfMonth, endOfMonth));

      if (eligibleStudents.length > 0) {
        // Create all records in a transaction
        await prisma.$transaction(async (tx) => {
          for (const student of eligibleStudents) {
            const snapshotData = createFeeSnapshot(student, month, yearInt);

            await tx.monthlyFees.upsert({
              where: {
                studentId_month_year: {
                  studentId: student.id,
                  month,
                  year: yearInt,
                },
              },
              update: {}, // never overwrite existing records
              create: snapshotData,
            });
          }
        });

        // Re-fetch with full relations
        fees = await prisma.monthlyFees.findMany({
          where: { month, year: yearInt },
          orderBy: { studentName: 'asc' },
        });
      }
    }

    res.json({ success: true, message: 'Fee records fetched', data: fees });
  } catch (error) {
    logger.error('Fees GET error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch fee records.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/fees/generate  { month, year }
// Manually sync/generate records — creates records for any eligible student
// who does NOT yet have a record for this month. Never overwrites existing.
// ---------------------------------------------------------------------------
router.post('/generate', async (req, res) => {
  try {
    const { month, year } = req.body;

    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'month and year are required.' });
    }

    const yearInt = parseInt(year);
    
    // Financial Lock check
    const locked = await isMonthLocked(month, yearInt);
    if (locked) {
      return res.status(400).json({ success: false, message: 'This month is locked and cannot be modified.' });
    }

    const { startOfMonth, endOfMonth } = getMonthDateRange(month, yearInt);

    const allStudents = await prisma.student.findMany({
      include: {
        room: { select: { roomNumber: true, roomName: true } },
        bed: { select: { bedId: true, bedLabel: true, monthlyCharge: true } },
      },
    });

    const eligibleStudents = allStudents.filter(s => isStudentEligible(s, startOfMonth, endOfMonth));

    await prisma.$transaction(async (tx) => {
      for (const student of eligibleStudents) {
        const snapshotData = createFeeSnapshot(student, month, yearInt);

        await tx.monthlyFees.upsert({
          where: {
            studentId_month_year: {
              studentId: student.id,
              month,
              year: yearInt,
            },
          },
          update: {}, // do not modify existing records
          create: snapshotData,
        });
      }
    });

    // Return the full list so frontend can refresh
    const fees = await prisma.monthlyFees.findMany({
      where: { month, year: yearInt },
      orderBy: { studentName: 'asc' },
    });

    res.json({ success: true, message: 'Fee records generated', data: fees });
  } catch (error) {
    logger.error('Fees generate error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate fee records.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/fees/generate-bulk  { month, year, studentIds }
// Generates fees only for the selected students
// ---------------------------------------------------------------------------
router.post('/generate-bulk', async (req, res) => {
  try {
    const { month, year, studentIds } = req.body;
    if (!month || !year || !studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({ success: false, message: 'month, year, and studentIds array are required.' });
    }

    const yearInt = parseInt(year);
    const locked = await isMonthLocked(month, yearInt);
    if (locked) return res.status(400).json({ success: false, message: 'Month is locked.' });

    const { startOfMonth, endOfMonth } = getMonthDateRange(month, yearInt);

    const students = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      include: {
        room: { select: { roomNumber: true, roomName: true } },
        bed: { select: { bedId: true, bedLabel: true, monthlyCharge: true } },
      },
    });

    const eligibleStudents = students.filter(s => isStudentEligible(s, startOfMonth, endOfMonth));
    let count = 0;

    await prisma.$transaction(async (tx) => {
      for (const student of eligibleStudents) {
        const snapshotData = createFeeSnapshot(student, month, yearInt);
        
        const existing = await tx.monthlyFees.findUnique({
          where: { studentId_month_year: { studentId: student.id, month, year: yearInt } }
        });
        
        if (!existing) {
          await tx.monthlyFees.create({ data: snapshotData });
          count++;
        }
      }
    });

    res.json({ success: true, message: `Generated fees for ${count} student(s).`, data: { count } });
  } catch (error) {
    logger.error('Fees generate-bulk error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate fees.' });
  }
});

// ---------------------------------------------------------------------------
// PATCH /api/fees/:id  { fees, electricityBill, extraBills }
// Updates a single fee record. Recalculates totalAmount and dueAmount server-side.
// paymentReceived is logically enforced by PaymentTransactions.
// ---------------------------------------------------------------------------
router.patch('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { fees, electricityBill, extraBills, paymentReceived } = req.body;

    const current = await prisma.monthlyFees.findUnique({ where: { id } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Fee record not found.' });
    }

    // Financial Lock check
    const locked = await isMonthLocked(current.month, current.year);
    if (locked) {
      return res.status(400).json({ success: false, message: 'This month is locked and cannot be modified.' });
    }

    // Use provided value or fall back to current record value
    const newFees = fees !== undefined ? parseFloat(fees) : current.fees;
    const newElec = electricityBill !== undefined ? parseFloat(electricityBill) : current.electricityBill;
    const newExtra = extraBills !== undefined ? parseFloat(extraBills) : current.extraBills;
    const currentPayment = paymentReceived !== undefined ? parseFloat(paymentReceived) : (current.paymentReceived || 0);

    const totals = calculateTotals(newFees, newElec, newExtra, currentPayment);

    const updated = await prisma.monthlyFees.update({
      where: { id },
      data: {
        fees: totals.fees,
        electricityBill: totals.electricityBill,
        extraBills: totals.extraBills,
        totalAmount: totals.totalAmount,
        paymentReceived: totals.paymentReceived,
        dueAmount: totals.dueAmount,
      },
    });

    res.json({ success: true, message: 'Fee record updated successfully', data: updated });
  } catch (error) {
    logger.error('Fees PATCH error:', error);
    res.status(500).json({ success: false, message: 'Failed to update fee record.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/fees/deleted-student/:id
// Permanently deletes all fee records (and related payment transactions via cascade)
// of a student who is already deleted/inactive.
// ---------------------------------------------------------------------------
router.delete('/deleted-student/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid fee record ID.' });
    }

    const currentFee = await prisma.monthlyFees.findUnique({
      where: { id },
      include: {
        student: true,
      },
    });

    if (!currentFee) {
      return res.status(404).json({ success: false, message: 'Fee record not found.' });
    }

    // Safety checks: student must either not exist, or exist but be inactive (soft-deleted)
    if (currentFee.student) {
      if (currentFee.student.active) {
        return res.status(400).json({
          success: false,
          message: 'Safety Error: Cannot permanently delete fee records for an active student.',
        });
      }
    }

    // Identify all monthly fee records belonging to this student.
    let recordsToDelete = [];
    if (currentFee.studentId !== null) {
      recordsToDelete = await prisma.monthlyFees.findMany({
        where: { studentId: currentFee.studentId },
        select: { id: true },
      });
    } else if (currentFee.studentSerialNumber !== null) {
      recordsToDelete = await prisma.monthlyFees.findMany({
        where: {
          studentSerialNumber: currentFee.studentSerialNumber,
          studentId: null,
        },
        select: { id: true },
      });
    } else {
      recordsToDelete = [{ id: currentFee.id }];
    }

    const recordIds = recordsToDelete.map(r => r.id);

    // Delete records from MonthlyFees. Database cascade constraints will delete associated transactions.
    await prisma.monthlyFees.deleteMany({
      where: {
        id: { in: recordIds },
      },
    });

    // Log the permanent deletion in the audit log
    const studentIdentifier = currentFee.studentName || `Serial #${currentFee.studentSerialNumber}`;
    await logAudit(
      'PERMANENT_DELETE_FEES',
      req.admin?.username,
      `Permanently deleted ${recordIds.length} fee records for archived student: ${studentIdentifier}`,
      `MonthlyFees:${id}`,
      currentFee,
      null
    );

    res.json({
      success: true,
      message: `Permanently deleted all fee records for ${studentIdentifier}.`,
      data: { deletedCount: recordIds.length, recordIds },
    });
  } catch (error) {
    logger.error('Permanent fee deletion error:', error);
    res.status(500).json({ success: false, message: 'Failed to permanently delete fee records.' });
  }
});

export default router;

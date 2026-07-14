import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { generateReceiptPDF } from '../utils/pdf.js';
import { isMonthLocked } from '../utils/fees.js';
import logger from '../utils/logger.js';

const router = Router();
router.use(authenticate);
router.use(requireRole(['Owner', 'Accountant']));

// ---------------------------------------------------------------------------
// GET /api/payments?monthlyFeeId=123
// Returns payments for a specific monthly fee record
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const { monthlyFeeId, studentId } = req.query;
    
    let where = {};
    if (monthlyFeeId) where.monthlyFeeId = parseInt(monthlyFeeId);
    if (studentId) where.monthlyFee = { studentId: parseInt(studentId) };

    const payments = await prisma.paymentTransaction.findMany({
      where,
      orderBy: { paymentDate: 'desc' },
      include: {
        monthlyFee: {
          select: { month: true, year: true, studentName: true, roomNumber: true }
        }
      }
    });
    res.json({ success: true, data: payments });
  } catch (error) {
    logger.error('Fetch payments error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payments.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/payments
// Creates a new payment transaction and updates MonthlyFees using Prisma $transaction
// ---------------------------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    const { monthlyFeeId, amount, paymentMode, paymentDate, remarks } = req.body;
    
    if (!monthlyFeeId || !amount || !paymentMode) {
      return res.status(400).json({ success: false, message: 'monthlyFeeId, amount, and paymentMode are required.' });
    }

    const amountFloat = parseFloat(amount);
    if (amountFloat <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than zero.' });
    }

    const feeRecord = await prisma.monthlyFees.findUnique({ where: { id: parseInt(monthlyFeeId) } });
    if (!feeRecord) {
      return res.status(404).json({ success: false, message: 'Fee record not found.' });
    }

    if (await isMonthLocked(feeRecord.month, feeRecord.year)) {
      return res.status(400).json({ success: false, message: 'This month is locked and cannot receive new payments.' });
    }

    if (amountFloat > feeRecord.dueAmount) {
      return res.status(400).json({ success: false, message: `Payment amount (${amountFloat}) cannot exceed remaining due (${feeRecord.dueAmount}).` });
    }

    // Auto-generate receipt number inside transaction to ensure uniqueness
    const result = await prisma.$transaction(async (tx) => {
      const settings = await tx.settings.findFirst() || { receiptPrefix: 'REC' };
      
      // Get the last payment transaction to increment the number
      const lastTx = await tx.paymentTransaction.findFirst({
        orderBy: { id: 'desc' }
      });
      const nextId = (lastTx ? lastTx.id : 0) + 1;
      const receiptNumber = `${settings.receiptPrefix}-${new Date().getFullYear()}-${String(nextId).padStart(6, '0')}`;

      // Create transaction
      const payment = await tx.paymentTransaction.create({
        data: {
          monthlyFeeId: feeRecord.id,
          amount: amountFloat,
          paymentMode,
          receiptNumber,
          paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
          remarks: remarks || null,
          createdBy: req.admin?.username || 'system'
        }
      });

      // Update MonthlyFees (increment paymentReceived, recalculate dueAmount)
      const newPaymentReceived = (feeRecord.paymentReceived || 0) + amountFloat;
      const newDueAmount = (feeRecord.totalAmount || 0) - newPaymentReceived;

      const updatedFee = await tx.monthlyFees.update({
        where: { id: feeRecord.id },
        data: {
          paymentReceived: newPaymentReceived,
          dueAmount: Math.max(0, newDueAmount) // Prevent negative due logically
        }
      });

      return { payment, updatedFee };
    });

    await logAudit(
      'CREATE_PAYMENT',
      req.admin?.username,
      `Received payment of ${amountFloat} for ${feeRecord.studentName}`,
      `MonthlyFees:${feeRecord.id}`,
      null,
      result.payment
    );

    res.json({ success: true, message: 'Payment recorded successfully', data: result });
  } catch (error) {
    logger.error('Create payment error:', error);
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Receipt number conflict. Please try again.' });
    }
    res.status(500).json({ success: false, message: 'Failed to record payment.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/payments/:id/receipt
// Generates and downloads a PDF receipt for a payment transaction
// ---------------------------------------------------------------------------
router.get('/:id/receipt', async (req, res) => {
  try {
    const payment = await prisma.paymentTransaction.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        monthlyFee: true
      }
    });

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found.' });
    }

    const settings = await prisma.settings.findFirst() || {
      hostelName: 'Hostel Name',
      address: '', phone: '', email: '', currency: 'INR'
    };

    // This will stream the PDF directly to the response
    await generateReceiptPDF(res, payment, settings);

  } catch (error) {
    logger.error('Receipt generation error:', error);
    // Don't send JSON if headers were already sent for PDF
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to generate receipt PDF.' });
    }
  }
});

export default router;

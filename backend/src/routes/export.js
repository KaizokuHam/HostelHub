import { Router } from 'express';
import ExcelJS from 'exceljs';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();

// All export routes require authentication
router.use(authenticate);
router.use(requireRole(['Owner', 'Manager']));

// ---------------------------------------------------------------------------
// GET /api/export/students — Export Active Students
// ---------------------------------------------------------------------------
router.get('/students', async (req, res) => {
  try {
    const { search = '', room = '' } = req.query;

    const where = { active: true };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { mobile: { contains: search } },
        { id: isNaN(parseInt(search)) ? undefined : parseInt(search) },
      ].filter((c) => !Object.values(c).includes(undefined));

      if (where.OR.length === 0) {
        where.OR = [{ name: { contains: search } }];
      }
    }

    if (room) {
      where.room = { roomNumber: parseInt(room) };
    }

    const students = await prisma.student.findMany({
      where,
      orderBy: { id: 'desc' },
      include: {
        room: { select: { roomNumber: true } },
        bed: { select: { bedId: true } },
      },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Active Students');

    sheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Mobile', key: 'mobile', width: 15 },
      { header: 'Father Name', key: 'fatherName', width: 25 },
      { header: 'Emergency Contact', key: 'emergencyContact', width: 15 },
      { header: 'College', key: 'college', width: 20 },
      { header: 'Course', key: 'course', width: 15 },
      { header: 'Year', key: 'year', width: 15 },
      { header: 'Room', key: 'room', width: 10 },
      { header: 'Bed', key: 'bed', width: 10 },
      { header: 'Joining Date', key: 'joiningDate', width: 15 },
      { header: 'Monthly Fee', key: 'monthlyFee', width: 15 },
      { header: 'Security Deposit', key: 'securityDeposit', width: 15 },
      { header: 'Description', key: 'description', width: 30 },
    ];

    students.forEach((student) => {
      sheet.addRow({
        ...student,
        room: student.room?.roomNumber || 'Not Assigned',
        bed: student.bed?.bedId || 'Not Assigned',
        joiningDate: student.joiningDate ? new Date(student.joiningDate).toLocaleDateString() : '',
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Active_Students.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error('Export students error:', error);
    res.status(500).json({ success: false, message: 'Failed to export students' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/export/past-students — Export Past Students
// ---------------------------------------------------------------------------
router.get('/past-students', async (req, res) => {
  try {
    const { search = '' } = req.query;

    const where = { active: false };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { mobile: { contains: search } },
        { id: isNaN(parseInt(search)) ? undefined : parseInt(search) },
      ].filter((c) => !Object.values(c).includes(undefined));
    }

    const students = await prisma.student.findMany({
      where,
      orderBy: { id: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Past Students');

    sheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Mobile', key: 'mobile', width: 15 },
      { header: 'Previous Room', key: 'previousRoomNumber', width: 15 },
      { header: 'Previous Bed', key: 'previousBedId', width: 15 },
      { header: 'Joining Date', key: 'joiningDate', width: 15 },
      { header: 'Leaving Date', key: 'leavingDate', width: 15 },
      { header: 'Description', key: 'description', width: 30 },
    ];

    students.forEach((student) => {
      sheet.addRow({
        ...student,
        joiningDate: student.joiningDate ? new Date(student.joiningDate).toLocaleDateString() : '',
        leavingDate: student.leavingDate ? new Date(student.leavingDate).toLocaleDateString() : '',
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Past_Students.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error('Export past students error:', error);
    res.status(500).json({ success: false, message: 'Failed to export past students' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/export/rooms — Export Rooms
// ---------------------------------------------------------------------------
router.get('/rooms', async (_req, res) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { roomNumber: 'asc' },
      include: {
        beds: { select: { occupied: true, monthlyCharge: true } },
      },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Rooms');

    sheet.columns = [
      { header: 'Room Number', key: 'roomNumber', width: 15 },
      { header: 'Room Name', key: 'roomName', width: 20 },
      { header: 'Total Beds', key: 'totalBeds', width: 15 },
      { header: 'Occupied Beds', key: 'occupiedBeds', width: 15 },
      { header: 'Vacant Beds', key: 'vacantBeds', width: 15 },
      { header: 'Bed Charge (avg)', key: 'avgCharge', width: 15 },
      { header: 'Description', key: 'description', width: 30 },
    ];

    rooms.forEach((room) => {
      const occupiedBeds = room.beds.filter((b) => b.occupied).length;
      const vacantBeds = room.totalBeds - occupiedBeds;
      const avgCharge = room.beds.length > 0 
        ? room.beds.reduce((acc, bed) => acc + bed.monthlyCharge, 0) / room.beds.length 
        : 0;

      sheet.addRow({
        ...room,
        occupiedBeds,
        vacantBeds,
        avgCharge,
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Rooms.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error('Export rooms error:', error);
    res.status(500).json({ success: false, message: 'Failed to export rooms' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/export/fees — Export Fees
// ---------------------------------------------------------------------------
router.get('/fees', async (req, res) => {
  try {
    const { month, year, search = '', filter = '' } = req.query;

    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'Month and year are required' });
    }

    const fees = await prisma.monthlyFees.findMany({
      where: {
        month,
        year: parseInt(year),
      },
      include: {
        student: {
          include: {
            room: true,
            bed: true,
          }
        }
      }
    });

    let filteredFees = fees;

    if (search) {
      const lowerSearch = search.toLowerCase();
      filteredFees = filteredFees.filter(f => 
        (f.studentName && f.studentName.toLowerCase().includes(lowerSearch)) ||
        (f.student && f.student.name.toLowerCase().includes(lowerSearch)) ||
        (f.roomNumber && f.roomNumber.toString().includes(lowerSearch)) ||
        (f.bedId && f.bedId.toLowerCase().includes(lowerSearch))
      );
    }

    if (filter) {
      if (filter === 'null_due') {
        filteredFees = filteredFees.filter(f => f.dueAmount === 0);
      } else if (filter === 'pending_due') {
        filteredFees = filteredFees.filter(f => f.dueAmount > 0);
      } else if (filter === 'assigned') {
        filteredFees = filteredFees.filter(f => f.roomNumber !== null);
      } else if (filter === 'unassigned') {
        filteredFees = filteredFees.filter(f => f.roomNumber === null);
      }
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`Fees ${month} ${year}`);

    // Exact order requested: Serial Number, Name, Bed Number, Fees, Electricity Bill, Extra Bills, Total Amount, Payment Received, Due Amount
    sheet.columns = [
      { header: 'Serial Number', key: 'serialNumber', width: 15 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Bed Number', key: 'bedNumber', width: 15 },
      { header: 'Fees', key: 'fees', width: 15 },
      { header: 'Electricity Bill', key: 'electricityBill', width: 15 },
      { header: 'Extra Bills', key: 'extraBills', width: 15 },
      { header: 'Total Amount', key: 'totalAmount', width: 15 },
      { header: 'Payment Received', key: 'paymentReceived', width: 20 },
      { header: 'Due Amount', key: 'dueAmount', width: 15 },
    ];

    filteredFees.forEach((f, index) => {
      sheet.addRow({
        serialNumber: index + 1,
        name: f.studentName || (f.student ? f.student.name : 'Unknown'),
        bedNumber: f.bedId || 'Not Assigned',
        fees: f.fees,
        electricityBill: f.electricityBill,
        extraBills: f.extraBills,
        totalAmount: f.totalAmount,
        paymentReceived: f.paymentReceived,
        dueAmount: f.dueAmount,
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Fees_${month}_${year}.xlsx"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error('Export fees error:', error);
    res.status(500).json({ success: false, message: 'Failed to export fees' });
  }
});

export default router;

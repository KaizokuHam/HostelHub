import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import ExcelJS from 'exceljs';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { photoUpload, documentUpload } from '../middleware/upload.js';
import logger from '../utils/logger.js';

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});
const router = Router();

// All student routes require authentication
router.use(authenticate);
router.use(requireRole(['Owner', 'Manager', 'Receptionist']));

// ---------------------------------------------------------------------------
// GET /api/students — List students with search, sort, and pagination
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const {
      active = 'true',
      assigned,
      search = '',
      room = '',
      sortBy = 'id',
      sortOrder = 'desc',
      page = '1',
      limit = '20',
    } = req.query;

    const isActive = active === 'true';
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where = { active: isActive };

    // Assigned filter
    if (assigned === 'true') {
      where.roomId = { not: null };
    } else if (assigned === 'false') {
      where.roomId = null;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { mobile: { contains: search } },
        { admissionNumber: { contains: search } },
        { id: isNaN(parseInt(search)) ? undefined : parseInt(search) },
      ].filter((condition) => !Object.values(condition).includes(undefined));

      if (where.OR.length === 0) {
        where.OR = [{ name: { contains: search } }];
      }
    }

    if (room) {
      where.room = { roomNumber: parseInt(room) };
    }

    // Build orderBy
    let orderBy = { id: 'desc' };
    
    if (sortBy === 'nameAsc') orderBy = { name: 'asc' };
    if (sortBy === 'nameDesc') orderBy = { name: 'desc' };
    if (sortBy === 'newest') orderBy = { id: 'desc' };
    if (sortBy === 'oldest') orderBy = { id: 'asc' };
    if (sortBy === 'roomAsc') orderBy = { room: { roomNumber: 'asc' } };
    if (sortBy === 'roomDesc') orderBy = { room: { roomNumber: 'desc' } };
    if (sortBy === 'bedAsc') orderBy = [ { room: { roomNumber: 'asc' } }, { bed: { bedLabel: 'asc' } } ];
    if (sortBy === 'bedDesc') orderBy = [ { room: { roomNumber: 'desc' } }, { bed: { bedLabel: 'desc' } } ];

    const includeRelations = {
      room: { select: { roomNumber: true, roomName: true } },
      bed: { select: { bedId: true, bedLabel: true, monthlyCharge: true } },
    };

    let students = [];
    let total = 0;

    // If sorting by room or bed, force unassigned to the bottom
    if (sortBy.startsWith('room') || sortBy.startsWith('bed')) {
      const assignedWhere = { ...where, roomId: { not: null } };
      const unassignedWhere = { ...where, roomId: null };
      
      const [totalAssigned, totalUnassigned] = await Promise.all([
        prisma.student.count({ where: assignedWhere }),
        prisma.student.count({ where: unassignedWhere })
      ]);
      total = totalAssigned + totalUnassigned;

      if (skip < totalAssigned) {
        const takeAssigned = Math.min(limitNum, totalAssigned - skip);
        const assignedStudents = await prisma.student.findMany({
          where: assignedWhere,
          orderBy,
          skip,
          take: takeAssigned,
          include: includeRelations,
        });
        students = [...assignedStudents];

        if (students.length < limitNum && totalUnassigned > 0) {
          const takeUnassigned = limitNum - students.length;
          const unassignedStudents = await prisma.student.findMany({
            where: unassignedWhere,
            orderBy: { id: 'desc' },
            skip: 0,
            take: takeUnassigned,
            include: includeRelations,
          });
          students = [...students, ...unassignedStudents];
        }
      } else {
        const unassignedSkip = skip - totalAssigned;
        students = await prisma.student.findMany({
          where: unassignedWhere,
          orderBy: { id: 'desc' },
          skip: unassignedSkip,
          take: limitNum,
          include: includeRelations,
        });
      }
    } else {
      // For name or date sorting, normal query is fine
      total = await prisma.student.count({ where });
      students = await prisma.student.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: includeRelations,
      });
    }

    res.json({
      success: true,
      message: 'Students fetched successfully',
      data: {
        students,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      }
    });
  } catch (error) {
    logger.error('List students error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch students.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/students/:id — Get single student details
// ---------------------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        room: { select: { id: true, roomNumber: true, roomName: true } },
        bed: { select: { id: true, bedId: true, bedLabel: true, monthlyCharge: true } },
        documents: true,
        timelineEvents: { orderBy: { timestamp: 'desc' } }
      },
    });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    res.json({ success: true, message: 'Student details fetched', data: student });
  } catch (error) {
    logger.error('Get student error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch student details.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students — Create a new student (only name required)
// ---------------------------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    const {
      name, fatherName, mobile, emergencyContact,
      college, course, year, address,
      roomId, bedId, joiningDate,
      monthlyFee, securityDeposit, description, remarks,
    } = req.body;

    // Validation
    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required.' });
    }

    let parsedBedId = bedId ? parseInt(bedId) : null;
    let parsedRoomId = roomId ? parseInt(roomId) : null;

    if (parsedBedId) {
      // Verify bed is vacant
      const bed = await prisma.bed.findUnique({ where: { id: parsedBedId } });
      if (!bed) return res.status(404).json({ success: false, message: 'Bed not found.' });
      if (bed.occupied) return res.status(409).json({ success: false, message: 'This bed is already occupied.' });
      
      parsedRoomId = bed.roomId; // Auto-derive room if bed is selected
    }

    // Create student and mark bed as occupied in a transaction
    const student = await prisma.$transaction(async (tx) => {
      // Generate Admission Number (HM-YYYY-XXXX)
      const currentYear = new Date().getFullYear();
      const lastStudent = await tx.student.findFirst({
        where: { admissionNumber: { startsWith: `HM-${currentYear}-` } },
        orderBy: { admissionNumber: 'desc' },
      });
      let nextNumber = 1;
      if (lastStudent && lastStudent.admissionNumber) {
        const parts = lastStudent.admissionNumber.split('-');
        if (parts.length === 3) {
          nextNumber = parseInt(parts[2], 10) + 1;
        }
      }
      const admissionNumber = `HM-${currentYear}-${String(nextNumber).padStart(4, '0')}`;

      const newStudent = await tx.student.create({
        data: {
          name,
          admissionNumber,
          fatherName: fatherName || null,
          mobile: mobile || null,
          emergencyContact: emergencyContact || null,
          college: college || null,
          course: course || null,
          year: year || null,
          address: address || null,
          roomId: parsedRoomId,
          bedId: parsedBedId,
          joiningDate: joiningDate ? new Date(joiningDate) : null,
          monthlyFee: monthlyFee ? parseFloat(monthlyFee) : null,
          securityDeposit: securityDeposit ? parseFloat(securityDeposit) : null,
          description: description || null,
          remarks: remarks || "",
          active: true,
        },
      });

      // Mark bed as occupied
      if (parsedBedId) {
        await tx.bed.update({
          where: { id: parsedBedId },
          data: { occupied: true },
        });
      }

      // Add Timeline Event
      await tx.timelineEvent.create({
        data: {
          studentId: newStudent.id,
          roomId: parsedRoomId,
          eventType: 'ADMISSION',
          description: `Student admitted to the hostel${parsedRoomId ? ` in Room ${parsedRoomId}` : ''}.`,
        }
      });

      return tx.student.findUnique({
        where: { id: newStudent.id },
        include: {
          room: { select: { roomNumber: true, roomName: true } },
          bed: { select: { bedId: true, bedLabel: true } },
        },
      });
    });

    res.status(201).json({ success: true, message: 'Student created successfully', data: student });
  } catch (error) {
    logger.error('Create student error:', error);
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'This bed is already assigned to another student.' });
    }
    res.status(500).json({ success: false, message: 'Failed to create student.' });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/students/:id — Edit student (handles optional fields & room transfer)
// ---------------------------------------------------------------------------
router.put('/:id', async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    const {
      name, fatherName, mobile, emergencyContact,
      college, course, year, address,
      roomId, bedId, joiningDate,
      monthlyFee, securityDeposit, description, remarks,
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required.' });
    }

    const existing = await prisma.student.findUnique({ where: { id: studentId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    // Handle room/bed transfer (unassign or reassign)
    const newBedId = bedId ? parseInt(bedId) : null;
    const bedChanged = newBedId !== existing.bedId;

    const student = await prisma.$transaction(async (tx) => {
      let finalRoomId = existing.roomId;
      
      if (bedChanged) {
        // Unassign logic: if newBedId is null, they are being unassigned
        
        // Vacate old bed if there was one
        if (existing.bedId) {
          await tx.bed.update({
            where: { id: existing.bedId },
            data: { occupied: false },
          });
        }
        
        if (newBedId) {
          // Assign to new bed
          const newBed = await tx.bed.findUnique({ where: { id: newBedId } });
          if (!newBed) throw new Error('New bed not found.');
          if (newBed.occupied) throw new Error('New bed is already occupied.');

          await tx.bed.update({
            where: { id: newBedId },
            data: { occupied: true },
          });
          
          finalRoomId = newBed.roomId;
        } else {
          // New bed is null, room should be null
          finalRoomId = null;
        }
      }

      // Update student
      await tx.student.update({
        where: { id: studentId },
        data: {
          name,
          fatherName: fatherName || null,
          mobile: mobile || null,
          emergencyContact: emergencyContact || null,
          college: college || null,
          course: course || null,
          year: year || null,
          address: address || null,
          joiningDate: joiningDate ? new Date(joiningDate) : null,
          monthlyFee: monthlyFee ? parseFloat(monthlyFee) : null,
          securityDeposit: securityDeposit ? parseFloat(securityDeposit) : null,
          description: description || null,
          remarks: remarks !== undefined ? remarks : undefined,
          roomId: finalRoomId,
          bedId: newBedId,
        },
      });

      if (bedChanged) {
        await tx.timelineEvent.create({
          data: {
            studentId: studentId,
            roomId: finalRoomId,
            eventType: 'ROOM_CHANGED',
            description: finalRoomId 
              ? `Moved to Room ${finalRoomId} (Bed ${newBedId})` 
              : `Room allocation removed.`,
          }
        });
      }

      return tx.student.findUnique({
        where: { id: studentId },
        include: {
          room: { select: { id: true, roomNumber: true, roomName: true } },
          bed: { select: { id: true, bedId: true, bedLabel: true, monthlyCharge: true } },
          documents: true,
          timelineEvents: { orderBy: { timestamp: 'desc' } }
        },
      });
    });

    res.json({ success: true, message: 'Student updated successfully', data: student });
  } catch (error) {
    logger.error('Update student error:', error);
    if (error.message.includes('bed')) {
      return res.status(409).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: 'Failed to update student.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/students/:id — Soft-delete student (move to past students)
// ---------------------------------------------------------------------------
router.delete('/:id', async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        room: { select: { roomNumber: true } },
        bed: { select: { bedId: true } },
      },
    });

    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
    if (!student.active) return res.status(400).json({ success: false, message: 'Student is already inactive.' });

    await prisma.$transaction(async (tx) => {
      await tx.student.update({
        where: { id: studentId },
        data: {
          active: false,
          leavingDate: new Date(),
          previousRoomNumber: student.room?.roomNumber || null,
          previousBedId: student.bed?.bedId || null,
          roomId: null,
          bedId: null,
        },
      });

      if (student.bedId) {
        await tx.bed.update({
          where: { id: student.bedId },
          data: { occupied: false },
        });
      }

      // Delete unpaid monthly fee records for unlocked months
      const unpaidFees = await tx.monthlyFees.findMany({
        where: {
          studentId,
          paymentReceived: 0,
        },
      });

      for (const fee of unpaidFees) {
        const lock = await tx.monthLock.findUnique({
          where: { month_year: { month: fee.month, year: fee.year } },
        });
        if (!lock || !lock.locked) {
          await tx.monthlyFees.delete({
            where: { id: fee.id },
          });
        }
      }

      await tx.timelineEvent.create({
        data: {
          studentId: studentId,
          eventType: 'ARCHIVED',
          description: `Student archived. Moved out of ${student.room?.roomName || 'unassigned room'}.`,
        }
      });
    });

    res.json({ success: true, message: `Student ${student.name} moved to past students.`, data: null });
  } catch (error) {
    logger.error('Soft-delete student error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete student.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/students/:id/permanent — Permanently delete an inactive student + files
// ---------------------------------------------------------------------------
router.delete('/:id/permanent', async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);

    const student = await prisma.student.findUnique({ 
      where: { id: studentId },
      include: { documents: true }
    });

    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
    if (student.active) {
      return res.status(400).json({ success: false, message: 'Cannot permanently delete an active student. Remove them first.' });
    }

    // Delete photo file
    const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
    if (student.photoPath) {
      const fullPath = path.join(baseStoragePath, 'photos', student.photoPath);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }

    // Delete document files
    if (student.documents && student.documents.length > 0) {
      for (const doc of student.documents) {
        const fullPath = path.join(baseStoragePath, 'documents', doc.fileName);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      }
    }

    // Database record and related documents (cascade delete) will be removed
    await prisma.student.delete({ where: { id: studentId } });

    res.json({ success: true, message: `Student record permanently deleted.`, data: null });
  } catch (error) {
    logger.error('Permanent delete student error:', error);
    res.status(500).json({ success: false, message: 'Failed to permanently delete student.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students/:id/photo — Upload student photo
// ---------------------------------------------------------------------------
router.post('/:id/photo', photoUpload.single('photo'), async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    if (!req.file) return res.status(400).json({ success: false, message: 'No photo provided.' });

    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    // Delete old photo if exists
    if (student.photoPath) {
      const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
      const oldPath = path.join(baseStoragePath, 'photos', student.photoPath);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const updated = await prisma.student.update({
      where: { id: studentId },
      data: { photoPath: req.file.filename }
    });

    res.json({ success: true, message: 'Photo uploaded successfully', data: updated });
  } catch (error) {
    logger.error('Photo upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to upload photo.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/students/:id/photo — Delete student photo
// ---------------------------------------------------------------------------
router.delete('/:id/photo', async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    
    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    if (student.photoPath) {
      const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
      const oldPath = path.join(baseStoragePath, 'photos', student.photoPath);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const updated = await prisma.student.update({
      where: { id: studentId },
      data: { photoPath: null }
    });

    res.json({ success: true, message: 'Photo deleted successfully', data: updated });
  } catch (error) {
    logger.error('Photo delete error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete photo.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students/:id/documents — Upload student document
// ---------------------------------------------------------------------------
router.post('/:id/documents', documentUpload.single('document'), async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    if (!req.file) return res.status(400).json({ success: false, message: 'No document provided.' });

    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    const doc = await prisma.document.create({
      data: {
        studentId,
        originalName: req.file.originalname,
        fileName: req.file.filename,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        filePath: req.file.filename, // served via /uploads/documents/:filename
      }
    });

    res.status(201).json({ success: true, message: 'Document uploaded successfully', data: doc });
  } catch (error) {
    logger.error('Document upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to upload document.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/students/:id/documents/:docId — Delete a document
// ---------------------------------------------------------------------------
router.delete('/:id/documents/:docId', async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    const docId = parseInt(req.params.docId);

    const doc = await prisma.document.findUnique({ where: { id: docId } });
    if (!doc || doc.studentId !== studentId) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    // Delete file
    const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
    const fullPath = path.join(baseStoragePath, 'documents', doc.fileName);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

    // Delete db record
    await prisma.document.delete({ where: { id: docId } });

    res.json({ success: true, message: 'Document deleted successfully.', data: null });
  } catch (error) {
    logger.error('Document delete error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete document.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students/bulk-checkout
// ---------------------------------------------------------------------------
router.post('/bulk-checkout', async (req, res) => {
  try {
    const { studentIds } = req.body;
    if (!studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({ success: false, message: 'studentIds array is required.' });
    }

    let successCount = 0;
    
    for (const studentId of studentIds) {
      const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: { room: { select: { roomNumber: true } }, bed: { select: { bedId: true } } }
      });
      
      if (student && student.active) {
        await prisma.$transaction(async (tx) => {
          await tx.student.update({
            where: { id: studentId },
            data: {
              active: false,
              leavingDate: new Date(),
              previousRoomNumber: student.room?.roomNumber || null,
              previousBedId: student.bed?.bedId || null,
              roomId: null,
              bedId: null,
            },
          });

          if (student.bedId) {
            await tx.bed.update({
              where: { id: student.bedId },
              data: { occupied: false },
            });
          }

          await tx.timelineEvent.create({
            data: {
              studentId: studentId,
              eventType: 'ARCHIVED',
              description: `Bulk archived. Moved out of ${student.room?.roomNumber ? 'Room ' + student.room.roomNumber : 'unassigned room'}.`,
            }
          });
        });
        successCount++;
      }
    }

    res.json({ success: true, message: `Successfully checked out ${successCount} student(s).`, data: { successCount } });
  } catch (error) {
    logger.error('Bulk checkout error:', error);
    res.status(500).json({ success: false, message: 'Failed to perform bulk checkout.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students/bulk-delete
// ---------------------------------------------------------------------------
router.post('/bulk-delete', requireRole(['Owner']), async (req, res) => {
  try {
    const { studentIds } = req.body;
    if (!studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({ success: false, message: 'studentIds array is required.' });
    }

    let successCount = 0;
    
    for (const studentId of studentIds) {
      const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: { documents: true }
      });
      
      if (student) {
        if (student.active && student.bedId) {
          await prisma.bed.update({
            where: { id: student.bedId },
            data: { occupied: false }
          });
        }
        
        const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
        if (student.photoPath) {
          const fullPath = path.join(baseStoragePath, 'photos', student.photoPath);
          if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        }
        if (student.documents && student.documents.length > 0) {
          for (const doc of student.documents) {
            const fullPath = path.join(baseStoragePath, 'documents', doc.fileName);
            if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
          }
        }
        await prisma.student.delete({ where: { id: studentId } });
        successCount++;
      }
    }

    res.json({ success: true, message: `Successfully permanently deleted ${successCount} student(s).`, data: { successCount } });
  } catch (error) {
    logger.error('Bulk delete error:', error);
    res.status(500).json({ success: false, message: 'Failed to perform bulk delete.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students/import-preview
// ---------------------------------------------------------------------------
router.post('/import-preview', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.worksheets[0];
    
    // Assuming first row is header
    const headers = worksheet.getRow(1).values;
    const headerMap = {};
    headers.forEach((h, i) => { if(h) headerMap[h.toString().toLowerCase().trim()] = i; });

    const nameIdx = headerMap['name'];
    const mobileIdx = headerMap['mobile'];

    if (!nameIdx) {
      return res.status(400).json({ success: false, message: 'Excel file must contain a "Name" column.' });
    }

    const rows = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const name = row.getCell(nameIdx).value?.toString()?.trim() || '';
      const mobile = mobileIdx ? row.getCell(mobileIdx).value?.toString()?.trim() : '';

      if (!name && !mobile) continue; // Skip completely empty rows

      let isValid = true;
      let error = null;

      if (!name) {
        isValid = false;
        error = 'Name is required';
      } else if (mobile && !/^\d{10}$/.test(mobile.replace(/\D/g, ''))) {
        isValid = false;
        error = 'Invalid mobile format';
      }

      rows.push({
        id: rowNumber,
        name,
        mobile,
        isValid,
        error
      });
    }

    res.json({ success: true, message: 'Preview generated', data: { rows } });
  } catch (error) {
    logger.error('Preview error:', error);
    res.status(500).json({ success: false, message: 'Failed to process Excel file for preview.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/students/bulk-import
// ---------------------------------------------------------------------------
router.post('/bulk-import', async (req, res) => {
  try {
    const { students } = req.body;
    if (!students || !Array.isArray(students)) {
      return res.status(400).json({ success: false, message: 'Students array is required.' });
    }

    let imported = 0;
    const currentYear = new Date().getFullYear();

    for (const student of students) {
      if (!student.name) continue;

      await prisma.$transaction(async (tx) => {
        const lastStudent = await tx.student.findFirst({
          where: { admissionNumber: { startsWith: `HM-${currentYear}-` } },
          orderBy: { admissionNumber: 'desc' },
        });
        let nextNumber = 1;
        if (lastStudent && lastStudent.admissionNumber) {
          const parts = lastStudent.admissionNumber.split('-');
          if (parts.length === 3) nextNumber = parseInt(parts[2], 10) + 1;
        }
        const admissionNumber = `HM-${currentYear}-${String(nextNumber).padStart(4, '0')}`;

        const newStudent = await tx.student.create({
          data: {
            name: student.name,
            admissionNumber,
            mobile: student.mobile || null,
            active: true,
            joiningDate: new Date(),
          }
        });

        await tx.timelineEvent.create({
          data: {
            studentId: newStudent.id,
            eventType: 'ADMISSION',
            description: 'Student imported via bulk Excel upload.',
          }
        });
        imported++;
      });
    }

    res.json({ success: true, message: `Successfully imported ${imported} students.` });
  } catch (error) {
    logger.error('Bulk import error:', error);
    res.status(500).json({ success: false, message: 'Failed to import students.' });
  }
});

export default router;

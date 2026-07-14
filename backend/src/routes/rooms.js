import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();

// All room routes require authentication and specific roles
router.use(authenticate);
router.use(requireRole(['Owner', 'Manager', 'Receptionist']));

// ---------------------------------------------------------------------------
// GET /api/rooms — List all rooms with bed occupancy summary
// ---------------------------------------------------------------------------
router.get('/', async (_req, res) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { roomNumber: 'asc' },
      include: {
        beds: {
          select: { id: true, bedLabel: true, bedId: true, occupied: true, monthlyCharge: true },
          orderBy: { bedLabel: 'asc' },
        },
        _count: { select: { students: { where: { active: true } } } },
      },
    });

    // Enrich each room with occupancy counts
    const enriched = rooms.map((room) => {
      const occupiedBeds = room.beds.filter((b) => b.occupied).length;
      const vacantBeds = room.totalBeds - occupiedBeds;
      const occupancyPercent = room.totalBeds > 0 
        ? Math.round((occupiedBeds / room.totalBeds) * 100) 
        : 0;

      return {
        ...room,
        occupiedBeds,
        vacantBeds,
        occupancyPercent,
      };
    });

    res.json({ success: true, message: 'Rooms fetched successfully', data: enriched });
  } catch (error) {
    logger.error('List rooms error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch rooms.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/rooms/:id — Room details with beds and assigned students
// ---------------------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const room = await prisma.room.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        beds: {
          orderBy: { bedLabel: 'asc' },
          include: {
            student: {
              where: { active: true },
              select: { id: true, name: true, mobile: true },
            },
          },
        },
        students: {
          where: { active: true },
          select: {
            id: true, name: true, fatherName: true, mobile: true,
            college: true, course: true, joiningDate: true, monthlyFee: true,
            bed: { select: { bedId: true, bedLabel: true } },
          },
        },
        timelineEvents: {
          orderBy: { timestamp: 'desc' }
        }
      },
    });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    const occupiedBeds = room.beds.filter((b) => b.occupied).length;

    res.json({
      success: true,
      message: 'Room details fetched successfully',
      data: {
        ...room,
        occupiedBeds,
        vacantBeds: room.totalBeds - occupiedBeds,
      }
    });
  } catch (error) {
    logger.error('Get room error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch room details.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/rooms — Create a new room with auto-generated beds
// ---------------------------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    const { roomNumber, roomName, totalBeds = 0, bedCharge = 0, description } = req.body;

    // Validation
    if (!roomNumber) {
      return res.status(400).json({ success: false, message: 'Room number is required.' });
    }

    if (totalBeds < 0 || totalBeds > 50) {
      return res.status(400).json({ success: false, message: 'Total beds must be between 0 and 50.' });
    }

    // Check for duplicate room number
    const existing = await prisma.room.findUnique({ where: { roomNumber: parseInt(roomNumber) } });
    if (existing) {
      return res.status(409).json({ success: false, message: `Room number ${roomNumber} already exists.` });
    }

    // Generate bed labels: A, B, C, ... (if beds > 0)
    const bedLabels = totalBeds > 0 ? Array.from({ length: parseInt(totalBeds) }, (_, i) =>
      String.fromCharCode(65 + i)
    ) : [];

    // Create room and beds in a transaction
    const room = await prisma.$transaction(async (tx) => {
      const newRoom = await tx.room.create({
        data: {
          roomNumber: parseInt(roomNumber),
          roomName: roomName || null,
          totalBeds: parseInt(totalBeds),
          description: description || null,
        },
      });

      // Create beds with auto-generated IDs (e.g., "1-A", "1-B")
      if (bedLabels.length > 0) {
        await tx.bed.createMany({
          data: bedLabels.map((label) => ({
            roomId: newRoom.id,
            bedLabel: label,
            bedId: `${newRoom.roomNumber}-${label}`,
            monthlyCharge: parseFloat(bedCharge),
            occupied: false,
          })),
        });
      }

      await tx.timelineEvent.create({
        data: {
          roomId: newRoom.id,
          eventType: 'ROOM_CREATED',
          description: `Room ${newRoom.roomNumber} created with ${totalBeds} beds.`,
        }
      });

      // Fetch complete room with beds
      return tx.room.findUnique({
        where: { id: newRoom.id },
        include: { beds: { orderBy: { bedLabel: 'asc' } } },
      });
    });

    res.status(201).json({ success: true, message: 'Room created successfully', data: room });
  } catch (error) {
    logger.error('Create room error:', error);
    res.status(500).json({ success: false, message: 'Failed to create room.' });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/rooms/:id — Update room details (name, description, bed charge)
// ---------------------------------------------------------------------------
router.put('/:id', async (req, res) => {
  try {
    const roomId = parseInt(req.params.id);
    const { roomName, description, bedCharge, addBeds = 0 } = req.body;

    const existing = await prisma.room.findUnique({ 
      where: { id: roomId },
      include: { beds: true }
    });
    
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    const room = await prisma.$transaction(async (tx) => {
      // If adding beds, figure out the next labels
      const currentBedsCount = existing.totalBeds;
      const newTotalBeds = currentBedsCount + parseInt(addBeds);
      
      const newBedLabels = [];
      if (addBeds > 0) {
        for (let i = 0; i < addBeds; i++) {
          newBedLabels.push(String.fromCharCode(65 + currentBedsCount + i));
        }
      }

      // Update room details
      await tx.room.update({
        where: { id: roomId },
        data: {
          roomName: roomName !== undefined ? (roomName || null) : undefined,
          description: description !== undefined ? (description || null) : undefined,
          totalBeds: newTotalBeds
        },
      });

      // Update existing bed charges if provided
      if (bedCharge !== undefined) {
        await tx.bed.updateMany({
          where: { roomId },
          data: { monthlyCharge: parseFloat(bedCharge) },
        });
      }

      // Create new beds if requested
      if (newBedLabels.length > 0) {
        // Use provided bedCharge or default to first existing bed's charge, or 0
        const charge = bedCharge !== undefined ? parseFloat(bedCharge) : 
                       (existing.beds.length > 0 ? existing.beds[0].monthlyCharge : 0);
                       
        await tx.bed.createMany({
          data: newBedLabels.map((label) => ({
            roomId: roomId,
            bedLabel: label,
            bedId: `${existing.roomNumber}-${label}`,
            monthlyCharge: charge,
            occupied: false,
          })),
        });
      }

      await tx.timelineEvent.create({
        data: {
          roomId: roomId,
          eventType: 'ROOM_UPDATED',
          description: `Room ${existing.roomNumber} updated.`,
        }
      });

      return tx.room.findUnique({
        where: { id: roomId },
        include: { beds: { orderBy: { bedLabel: 'asc' } } },
      });
    });

    res.json({ success: true, message: 'Room updated successfully', data: room });
  } catch (error) {
    logger.error('Update room error:', error);
    res.status(500).json({ success: false, message: 'Failed to update room.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/rooms/:id — Delete room (blocked if students are assigned)
// ---------------------------------------------------------------------------
router.delete('/:id', async (req, res) => {
  try {
    const roomId = parseInt(req.params.id);

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: { students: { where: { active: true } } },
    });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    if (room.students.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete room ${room.roomNumber}. It has ${room.students.length} active student(s) assigned.`,
      });
    }

    // Delete room (beds cascade-deleted via onDelete: Cascade)
    await prisma.room.delete({ where: { id: roomId } });

    res.json({ success: true, message: `Room ${room.roomNumber} deleted successfully.`, data: null });
  } catch (error) {
    logger.error('Delete room error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete room.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/rooms/:id/beds/vacant — Get vacant beds for a room (used in forms)
// ---------------------------------------------------------------------------
router.get('/:id/beds/vacant', async (req, res) => {
  try {
    const roomId = parseInt(req.params.id);

    const beds = await prisma.bed.findMany({
      where: { roomId, occupied: false },
      orderBy: { bedLabel: 'asc' },
      select: { id: true, bedLabel: true, bedId: true, monthlyCharge: true },
    });

    res.json({ success: true, message: 'Vacant beds fetched successfully', data: beds });
  } catch (error) {
    logger.error('Get vacant beds error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch vacant beds.' });
  }
});

export default router;

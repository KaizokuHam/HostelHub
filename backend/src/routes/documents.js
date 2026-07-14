import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import path from 'path';
import logger from '../utils/logger.js';

const router = Router();
router.use(authenticate);

// GET /api/documents
// Retrieves a list of all documents
router.get('/', async (req, res) => {
  try {
    const { search, type } = req.query;

    const where = {};
    
    if (type && type !== 'all') {
      where.fileType = type;
    }

    if (search) {
      where.OR = [
        { fileType: { contains: search } },
        { student: { name: { contains: search } } }
      ];
    }

    const documents = await prisma.document.findMany({
      where,
      include: {
        student: { select: { id: true, name: true, admissionNumber: true, room: { select: { roomNumber: true } } } }
      },
      orderBy: { uploadDate: 'desc' },
      take: 50 // Limit for performance, maybe add pagination later
    });

    res.json({ success: true, data: documents });
  } catch (error) {
    logger.error('Error fetching documents:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch documents.' });
  }
});

export default router;

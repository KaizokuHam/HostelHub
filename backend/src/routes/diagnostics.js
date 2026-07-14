import { Router } from 'express';
import os from 'os';
import fs from 'fs';
import path from 'path';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = Router();

function getFolderSize(folderPath) {
  if (!fs.existsSync(folderPath)) return 0;
  let totalSize = 0;
  const files = fs.readdirSync(folderPath);
  for (const file of files) {
    const filePath = path.join(folderPath, file);
    const stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      totalSize += getFolderSize(filePath);
    } else {
      totalSize += stats.size;
    }
  }
  return totalSize;
}

router.use(authenticate);
router.use(requireRole(['Owner', 'Manager']));

router.get('/', async (req, res) => {
  try {
    // Collect database stats
    const [
      adminCount,
      studentCount,
      roomCount,
      bedCount,
      feesCount,
      documentCount,
      systemInfo,
    ] = await Promise.all([
      prisma.admin.count(),
      prisma.student.count(),
      prisma.room.count(),
      prisma.bed.count(),
      prisma.monthlyFees.count(),
      prisma.document.count(),
      prisma.systemInfo.findFirst(),
    ]);

    const dbStats = {
      admins: adminCount,
      students: studentCount,
      rooms: roomCount,
      beds: bedCount,
      feeRecords: feesCount,
      documents: documentCount,
    };

    // System stats
    const systemStats = {
      platform: os.platform(),
      arch: os.arch(),
      cpus: os.cpus().length,
      totalMemory: (os.totalmem() / 1024 / 1024 / 1024).toFixed(2) + ' GB',
      freeMemory: (os.freemem() / 1024 / 1024 / 1024).toFixed(2) + ' GB',
      uptime: os.uptime(),
    };

    // Process stats
    const processStats = {
      pid: process.pid,
      nodeVersion: process.version,
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime(),
      cwd: process.cwd(),
    };

    const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
    const backupDir = path.join(baseStoragePath, 'backups');
    const uploadDir = baseStoragePath;
    const logDir = path.join(process.cwd(), 'logs');

    const storageStats = {
      backupsSize: getFolderSize(backupDir),
      uploadsSize: getFolderSize(uploadDir),
      logsSize: getFolderSize(logDir)
    };

    res.json({
      success: true,
      message: 'Diagnostics fetched successfully',
      data: {
        dbStats,
        systemStats,
        processStats,
        storageStats,
        systemInfo: systemInfo || null,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Diagnostics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch diagnostics' });
  }
});

router.get('/audit', async (req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({
      take: 100,
      orderBy: { timestamp: 'desc' }
    });
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
  }
});

export default router;

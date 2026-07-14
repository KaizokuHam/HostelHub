import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import logger from '../utils/logger.js';
import bcrypt from 'bcryptjs';
import { exec } from 'child_process';
import path from 'path';
import fs from 'fs';
import util from 'util';

const execPromise = util.promisify(exec);

const router = Router();
router.use(authenticate);
router.use(requireRole(['Owner']));

// ---------------------------------------------------------------------------
// GET /api/settings
// Fetch hostel settings
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    let settings = await prisma.settings.findFirst();
    if (!settings) {
      settings = await prisma.settings.create({ data: {} });
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    logger.error('Settings GET error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch settings.' });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/settings
// Update hostel settings
// ---------------------------------------------------------------------------
router.put('/', async (req, res) => {
  try {
    const data = req.body;
    let settings = await prisma.settings.findFirst();
    
    if (settings) {
      settings = await prisma.settings.update({
        where: { id: settings.id },
        data
      });
    } else {
      settings = await prisma.settings.create({ data });
    }

    await logAudit(
      'UPDATE_SETTINGS',
      req.admin?.username,
      'Updated hostel settings',
      null,
      null,
      null
    );

    res.json({ success: true, message: 'Settings updated successfully', data: settings });
  } catch (error) {
    logger.error('Settings PUT error:', error);
    res.status(500).json({ success: false, message: 'Failed to update settings.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/settings/license
// Fetch license info
// ---------------------------------------------------------------------------
router.get('/license', async (req, res) => {
  try {
    let license = await prisma.license.findFirst();
    if (!license) {
      license = await prisma.license.create({ data: {} });
    }
    res.json({ success: true, data: license });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch license info.' });
  }
});

function getDbConfig() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const regex = /mysql:\/\/(.*?):(.*?)@(.*?):(\d+)\/(.*)/;
  const match = url.match(regex);
  if (!match) return null;
  return {
    user: decodeURIComponent(match[1]),
    password: decodeURIComponent(match[2]),
    host: match[3],
    port: match[4],
    database: match[5].split('?')[0]
  };
}

// ---------------------------------------------------------------------------
// POST /api/settings/factory-reset
// Secure Factory Reset
// ---------------------------------------------------------------------------
router.post('/factory-reset', async (req, res) => {
  try {
    const { password, confirmResetText, backupBeforeReset } = req.body;

    if (!password || confirmResetText !== 'RESET') {
      return res.status(400).json({ success: false, message: 'Invalid confirmation text or password.' });
    }

    const admin = await prisma.admin.findUnique({ where: { id: req.admin.id } });
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin user not found.' });
    }

    const validPassword = await bcrypt.compare(password, admin.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    if (backupBeforeReset) {
      const config = getDbConfig();
      if (!config) {
        logger.error('Failed to parse database configuration for mysqldump before factory reset.');
      } else {
        const backupDir = path.join(process.cwd(), 'uploads', 'backups');
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }
        const timestamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').split('.')[0];
        const filename = `FactoryResetBackup_${timestamp}.sql`;
        const filepath = path.join(backupDir, filename);

        const cmd = `mysqldump -u ${config.user} -p"${config.password}" -h ${config.host} -P ${config.port} ${config.database} > "${filepath}"`;
        try {
          await execPromise(cmd);
          logger.info(`Database backup created successfully before factory reset: ${filename}`);
        } catch (backupError) {
          logger.error('Database backup failed before factory reset:', backupError);
        }
      }
    }

    const tables = [
      'Admin',
      'Room',
      'Bed',
      'Student',
      'Document',
      'MonthlyFees',
      'MonthLock',
      'SystemInfo',
      'PaymentTransaction',
      'Settings',
      'License',
      'AuditLog',
      'TimelineEvent',
      'Notification'
    ];

    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0;');
      for (const table of tables) {
        await tx.$executeRawUnsafe(`TRUNCATE TABLE \`${table}\`;`);
        await tx.$executeRawUnsafe(`ALTER TABLE \`${table}\` AUTO_INCREMENT = 1;`);
      }
      await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1;');
    }, { timeout: 30000 });

    global.SETUP_REQUIRED = true;

    res.json({
      success: true,
      message: 'Factory reset completed successfully. System is now in Setup Mode.',
    });
  } catch (error) {
    logger.error('Factory reset route error:', error);
    res.status(500).json({ success: false, message: 'Failed to perform factory reset.' });
  }
});

export default router;

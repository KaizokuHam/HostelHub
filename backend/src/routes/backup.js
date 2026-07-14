import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { exec } from 'child_process';
import path from 'path';
import fs from 'fs';
import util from 'util';
import logger from '../utils/logger.js';

const execPromise = util.promisify(exec);
const router = Router();
router.use(authenticate);
router.use(requireRole(['Owner']));

// Parse DATABASE_URL for mysql credentials
function getDbConfig() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  // mysql://user:pass@host:port/dbname
  const regex = /mysql:\/\/(.*?):(.*?)@(.*?):(\d+)\/(.*)/;
  const match = url.match(regex);
  if (!match) return null;
  return {
    user: decodeURIComponent(match[1]),
    password: decodeURIComponent(match[2]),
    host: match[3],
    port: match[4],
    database: match[5].split('?')[0] // remove query params if any
  };
}

// Ensure backups dir exists
const backupDir = path.join(process.cwd(), 'uploads', 'backups');
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

// ---------------------------------------------------------------------------
// GET /api/backup
// List all backups
// ---------------------------------------------------------------------------
router.get('/', (req, res) => {
  try {
    const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.sql'));
    const backups = files.map(file => {
      const stats = fs.statSync(path.join(backupDir, file));
      return {
        filename: file,
        size: stats.size,
        createdAt: stats.birthtime
      };
    }).sort((a, b) => b.createdAt - a.createdAt);

    res.json({ success: true, data: backups });
  } catch (error) {
    logger.error('Backup GET error:', error);
    res.status(500).json({ success: false, message: 'Failed to list backups.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/backup
// Create a manual backup
// ---------------------------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    const config = getDbConfig();
    if (!config) {
      return res.status(500).json({ success: false, message: 'Database configuration not parseable for mysqldump.' });
    }

    const timestamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').split('.')[0];
    const filename = `HostelBackup_${timestamp}.sql`;
    const filepath = path.join(backupDir, filename);

    // Build mysqldump command
    const cmd = `mysqldump -u ${config.user} -p"${config.password}" -h ${config.host} -P ${config.port} ${config.database} > "${filepath}"`;

    await execPromise(cmd);

    await logAudit('CREATE_BACKUP', req.admin?.username, `Manual database backup created: ${filename}`);

    res.json({ success: true, message: 'Backup created successfully.', data: { filename } });
  } catch (error) {
    logger.error('Backup POST error:', error);
    res.status(500).json({ success: false, message: 'Failed to create backup. Ensure mysqldump is installed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/backup/restore
// Restore from an existing backup filename
// ---------------------------------------------------------------------------
router.post('/restore', async (req, res) => {
  try {
    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ success: false, message: 'Filename is required.' });
    }

    if (!/^[a-zA-Z0-9_\-\.]+\.sql$/.test(filename)) {
      return res.status(400).json({ success: false, message: 'Invalid backup filename.' });
    }

    const filepath = path.join(backupDir, filename);
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ success: false, message: 'Backup file not found.' });
    }

    const config = getDbConfig();
    if (!config) {
      return res.status(500).json({ success: false, message: 'Database configuration not parseable for mysql.' });
    }

    // Build mysql restore command
    const cmd = `mysql -u ${config.user} -p"${config.password}" -h ${config.host} -P ${config.port} ${config.database} < "${filepath}"`;

    await execPromise(cmd);

    await logAudit('RESTORE_BACKUP', req.admin?.username, `Database restored from backup: ${filename}`);

    res.json({ success: true, message: 'Database restored successfully.' });
  } catch (error) {
    logger.error('Backup RESTORE error:', error);
    res.status(500).json({ success: false, message: 'Failed to restore backup. Ensure mysql CLI is installed.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/backup/:filename
// Delete a backup
// ---------------------------------------------------------------------------
router.delete('/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    if (!/^[a-zA-Z0-9_\-\.]+\.sql$/.test(filename)) {
      return res.status(400).json({ success: false, message: 'Invalid backup filename.' });
    }

    const filepath = path.join(backupDir, filename);

    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }

    res.json({ success: true, message: 'Backup deleted successfully.' });
  } catch (error) {
    logger.error('Backup DELETE error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete backup.' });
  }
});

export default router;

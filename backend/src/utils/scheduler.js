import cron from 'node-cron';
import { exec } from 'child_process';
import util from 'util';
import path from 'path';
import fs from 'fs';
import { backupLogger } from './logger.js';
import prisma from './prisma.js';

const execAsync = util.promisify(exec);

async function performBackup() {
  try {
    const settings = await prisma.settings.findFirst();
    const backupDir = settings?.backupPath || path.join(process.cwd(), 'backups');
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backup_${timestamp}.sql`;
    const filepath = path.join(backupDir, filename);

    // Extract DB credentials from DATABASE_URL
    const dbUrl = process.env.DATABASE_URL || '';
    const match = dbUrl.match(/mysql:\/\/([^:]+):([^@]*)@([^:]+):(\d+)\/([^?]+)/);
    
    if (!match) {
      throw new Error('Invalid DATABASE_URL format for mysqldump');
    }

    const [, user, password, host, port, dbName] = match;
    const decodedUser = decodeURIComponent(user);
    const decodedPassword = decodeURIComponent(password);
    const passArg = decodedPassword ? `-p"${decodedPassword}"` : '';
    
    const cmd = `mysqldump -h ${host} -P ${port} -u ${decodedUser} ${passArg} ${dbName} > "${filepath}"`;
    
    backupLogger.info(`Starting backup: ${filename}`);
    await execAsync(cmd);
    backupLogger.info(`Backup completed successfully: ${filepath}`);

    // Clean old backups (keep last 7 days for daily, or keep last X based on config)
    // Simplified: keep last 10 backups
    const files = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.sql'))
      .map(f => ({ name: f, time: fs.statSync(path.join(backupDir, f)).mtime.getTime() }))
      .sort((a, b) => b.time - a.time);

    const MAX_BACKUPS = 10;
    if (files.length > MAX_BACKUPS) {
      for (let i = MAX_BACKUPS; i < files.length; i++) {
        fs.unlinkSync(path.join(backupDir, files[i].name));
        backupLogger.info(`Deleted old backup: ${files[i].name}`);
      }
    }

  } catch (error) {
    backupLogger.error(`Backup failed: ${error.message}`);
  }
}

export function initScheduler() {
  // Run daily at 2:00 AM
  cron.schedule('0 2 * * *', () => {
    backupLogger.info('Triggering scheduled daily backup...');
    performBackup();
  });
}

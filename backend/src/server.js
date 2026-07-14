import './utils/env.js';
import express from 'express';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import roomRoutes from './routes/rooms.js';
import studentRoutes from './routes/students.js';
import exportRoutes from './routes/export.js';
import feesRoutes from './routes/fees.js';
import paymentsRoutes from './routes/payments.js';
import settingsRoutes from './routes/settings.js';
import backupRoutes from './routes/backup.js';
import reportsRoutes from './routes/reports.js';
import searchRoutes from './routes/search.js';
import diagnosticsRoutes from './routes/diagnostics.js';
import notificationRoutes from './routes/notifications.js';
import calendarRoutes from './routes/calendar.js';
import documentsRoutes from './routes/documents.js';
import setupRoutes from './routes/setup.js';
import prisma from './utils/prisma.js';
import logger from './utils/logger.js';
import { initScheduler } from './utils/scheduler.js';
import fs from 'fs';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read version info
const pkgPath = path.join(__dirname, '../package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const app = express();
const PORT = process.env.PORT || 5000;

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request Logger
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.originalUrl}`);
  next();
});

// Serve static files from uploads directory
const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
app.use('/uploads', express.static(baseStoragePath));

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.use('/api/setup', setupRoutes);

app.use((req, res, next) => {
  if (global.SETUP_REQUIRED && !req.path.startsWith('/api/setup')) {
    return res.status(503).json({ success: false, setupRequired: true, message: 'Application setup is required.' });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/fees', feesRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/diagnostics', diagnosticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/documents', documentsRoutes);

// Health check
app.get('/api/health', async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = 'error';
    logger.error('Health check DB error:', err);
  }

  res.json({
    status: dbStatus === 'connected' ? 'ok' : 'error',
    api: 'running',
    database: dbStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Version info
app.get('/api/version', async (_req, res) => {
  try {
    const sysInfo = await prisma.systemInfo.findFirst();
    res.json({
      version: sysInfo ? sysInfo.appVersion : pkg.version,
      buildDate: sysInfo ? sysInfo.createdAt.toISOString() : new Date().toISOString(),
      schemaVersion: sysInfo ? sysInfo.schemaVersion : '1.0.0',
      databaseVersion: sysInfo ? sysInfo.databaseVersion : '1.0.0'
    });
  } catch (error) {
    res.json({
      version: pkg.version,
      buildDate: new Date().toISOString(),
      schemaVersion: '1.0.0',
      databaseVersion: '1.0.0'
    });
  }
});

// ---------------------------------------------------------------------------
// Global error handler
// ---------------------------------------------------------------------------
app.use((err, _req, res, _next) => {
  logger.error(err.stack || err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ---------------------------------------------------------------------------
// Helper to parse DATABASE_URL
function parseDatabaseUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return {
      user: decodeURIComponent(parsed.username) || 'root',
      password: decodeURIComponent(parsed.password) || '',
      host: parsed.hostname || 'localhost',
      port: parsed.port || '3306',
      database: parsed.pathname.startsWith('/') ? parsed.pathname.substring(1) : 'hostel'
    };
  } catch (e) {
    try {
      const match = url.match(/mysql:\/\/([^:]+):?([^@]*)@([^:]+):?(\d*)\/(.+)/);
      if (match) {
        return {
          user: decodeURIComponent(match[1]),
          password: decodeURIComponent(match[2]),
          host: match[3],
          port: match[4] || '3306',
          database: match[5]
        };
      }
    } catch (err) {}
    return null;
  }
}

// Start server
// ---------------------------------------------------------------------------
app.listen(PORT, async () => {
  logger.info(`🏠 Hostel Management API running on http://localhost:${PORT}`);
  
  if (!process.env.DATABASE_URL) {
    global.SETUP_REQUIRED = true;
    logger.warn('DATABASE_URL is invalid or empty. System is in SETUP MODE.');
    return;
  }

  const dbConfig = parseDatabaseUrl(process.env.DATABASE_URL);
  if (!dbConfig) {
    global.SETUP_REQUIRED = true;
    logger.warn('DATABASE_URL format is invalid. System is in SETUP MODE.');
    return;
  }

  try {
    // Connect using mysql2 directly to avoid loading Prisma engine DLL in Setup Mode (Windows file lock issue)
    const connection = await mysql.createConnection({
      host: dbConfig.host,
      port: parseInt(dbConfig.port) || 3306,
      user: dbConfig.user,
      password: dbConfig.password,
      database: dbConfig.database
    });

    const [tables] = await connection.query(`SHOW TABLES LIKE 'Admin'`);
    if (tables.length === 0) {
      global.SETUP_REQUIRED = true;
      logger.warn('Admin table does not exist. System is in SETUP MODE.');
      await connection.end();
    } else {
      const [rows] = await connection.query(`SELECT id FROM Admin WHERE role = 'Owner' LIMIT 1`);
      await connection.end();

      if (rows.length === 0) {
        global.SETUP_REQUIRED = true;
        logger.warn('No Owner user found. System is in SETUP MODE.');
      } else {
        global.SETUP_REQUIRED = false;
        logger.info('Database connected and ready. Running pending migrations...');
        try {
          const { exec } = await import('child_process');
          const util = await import('util');
          const execAsync = util.promisify(exec);
          
          let migrationCmd = 'npx prisma migrate deploy';
          const backendDir = path.resolve(path.join(__dirname, '..'));
          let execOptions = { cwd: backendDir };
          if (process.env.ELECTRON_RUN_AS_NODE === '1') {
            // Inside packaged Electron app, run local Prisma CLI module directly
            const prismaCliPath = path.join(__dirname, '../node_modules/prisma/build/index.js');
            let nodePath = process.execPath;
            if (path.basename(nodePath).toLowerCase().startsWith('node')) {
              const possibleExe = path.join(__dirname, '..', '..', '..', 'Hostel Management System.exe');
              if (fs.existsSync(possibleExe)) {
                nodePath = possibleExe;
              }
            }
            migrationCmd = `"${nodePath}" "${prismaCliPath}" migrate deploy`;
            execOptions = {
              cwd: backendDir,
              env: {
                ...process.env,
                ELECTRON_RUN_AS_NODE: '1'
              }
            };
          }
          
          await execAsync(migrationCmd, execOptions);
          logger.info('Migrations applied successfully.');
          initScheduler();
        } catch (migrationError) {
          logger.error('Failed to apply migrations: ' + migrationError.message);
        }
      }
    }
  } catch (error) {
    global.SETUP_REQUIRED = true;
    logger.error('Database connection failed on startup. System is in SETUP MODE: ' + error.message);
  }
});

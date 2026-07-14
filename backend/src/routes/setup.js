import { Router } from 'express';
import { exec } from 'child_process';
import util from 'util';
import mysql from 'mysql2/promise';
import prisma from '../utils/prisma.js';
import { initScheduler } from '../utils/scheduler.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const execAsync = util.promisify(exec);
const router = Router();
let isInitializing = false;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve paths relative to setup.js
const backendDir = path.resolve(path.join(__dirname, '..', '..'));
const envPath = path.resolve(path.join(backendDir, '.env'));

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
    // Fallback parser if URL fails for custom schemes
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

// Helper to run Prisma or Node commands safely, with Electron packaging compatibility
async function runCmd(cmdArgs, isNode = false) {
  let cmd = isNode ? `node ${cmdArgs.join(' ')}` : `npx prisma ${cmdArgs.join(' ')}`;
  let execOptions = { cwd: backendDir };

  if (process.env.ELECTRON_RUN_AS_NODE === '1') {
    let nodePath = process.execPath;
    if (path.basename(nodePath).toLowerCase().startsWith('node')) {
      const possibleExe = path.join(__dirname, '..', '..', '..', '..', 'Hostel Management System.exe');
      if (fs.existsSync(possibleExe)) {
        nodePath = possibleExe;
      }
    }

    if (isNode) {
      cmd = `"${nodePath}" ${cmdArgs.join(' ')}`;
    } else {
      const prismaCliPath = path.join(backendDir, 'node_modules/prisma/build/index.js');
      cmd = `"${nodePath}" "${prismaCliPath}" ${cmdArgs.join(' ')}`;
    }

    execOptions = {
      cwd: backendDir,
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: '1'
      }
    };
  }

  const { stdout, stderr } = await execAsync(cmd, execOptions);
  return { stdout, stderr };
}

// GET /api/setup/status
router.get('/status', async (req, res) => {
  try {
    let dbConnected = false;
    let adminExists = false;

    // Try a simple query using mysql2 to avoid loading Prisma engine DLL in Setup Mode (Windows file lock issue)
    try {
      if (process.env.DATABASE_URL) {
        const dbConfig = parseDatabaseUrl(process.env.DATABASE_URL);
        if (dbConfig) {
          const connection = await mysql.createConnection({
            host: dbConfig.host,
            port: parseInt(dbConfig.port) || 3306,
            user: dbConfig.user,
            password: dbConfig.password,
            database: dbConfig.database
          });
          
          dbConnected = true;
          
          const [tables] = await connection.query(`SHOW TABLES LIKE 'Admin'`);
          if (tables.length > 0) {
            const [rows] = await connection.query(`SELECT id FROM Admin WHERE role = 'Owner' LIMIT 1`);
            adminExists = rows.length > 0;
          }
          await connection.end();
        }
      }
    } catch (err) {
      // Not connected or DB does not exist
    }

    // Try to parse existing database configuration to pre-populate form
    const dbConfig = parseDatabaseUrl(process.env.DATABASE_URL) || {
      user: 'root',
      password: '',
      host: 'localhost',
      port: '3306',
      database: 'hostel'
    };

    res.json({
      success: true,
      dbConnected,
      adminExists,
      setupRequired: !!global.SETUP_REQUIRED,
      dbConfig: {
        user: dbConfig.user,
        password: dbConfig.password ? '●●●●●●●●' : '',
        host: dbConfig.host,
        port: dbConfig.port,
        database: dbConfig.database
      }
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message
    });
  }
});

// POST /api/setup/test-connection
router.post('/test-connection', async (req, res) => {
  let { host, port, user, password, database } = req.body;
  if (password === '●●●●●●●●') {
    const existingConfig = parseDatabaseUrl(process.env.DATABASE_URL);
    password = existingConfig ? existingConfig.password : '';
  }

  try {
    // 1. Attempt connection to MySQL server (without database to verify credentials)
    let connection;
    try {
      connection = await mysql.createConnection({
        host: host || 'localhost',
        port: parseInt(port) || 3306,
        user: user || 'root',
        password: password || ''
      });
    } catch (err) {
      // Analyze error code
      if (err.code === 'ER_ACCESS_DENIED_ERROR' || err.errno === 1045) {
        return res.json({
          success: false,
          errorType: 'auth',
          message: 'Authentication failed. Please verify MySQL Username and Password.'
        });
      }
      return res.json({
        success: false,
        errorType: 'conn',
        message: `Could not connect to MySQL: ${err.message}`
      });
    }

    // 2. Connection succeeded, now check if the target database exists
    const targetDb = database || 'hostel';
    const [rows] = await connection.query(`SHOW DATABASES LIKE ?`, [targetDb]);
    const dbExists = rows.length > 0;

    await connection.end();

    res.json({
      success: true,
      dbExists,
      message: dbExists 
        ? '✅ Connection Successful' 
        : '✅ Connection Successful (Database does not exist and will be created during initialization)'
    });
  } catch (error) {
    res.json({
      success: false,
      errorType: 'other',
      message: error.message
    });
  }
});

// POST /api/setup/save-config
router.post('/save-config', async (req, res) => {
  let { host, port, user, password, database } = req.body;
  if (password === '●●●●●●●●') {
    const existingConfig = parseDatabaseUrl(process.env.DATABASE_URL);
    password = existingConfig ? existingConfig.password : '';
  }
  try {
    const targetDb = database || 'hostel';
    const encodedUser = encodeURIComponent(user || 'root');
    const encodedPassword = encodeURIComponent(password || '');
    const dbUrl = `mysql://${encodedUser}:${encodedPassword}@${host || 'localhost'}:${port || 3306}/${targetDb}`;

    // Update process.env
    process.env.DATABASE_URL = dbUrl;

    // Write to backend/.env
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    // Replace DATABASE_URL or append it
    if (envContent.match(/^DATABASE_URL=/m)) {
      envContent = envContent.replace(/^DATABASE_URL=.*/m, `DATABASE_URL="${dbUrl}"`);
    } else {
      envContent = `DATABASE_URL="${dbUrl}"\n${envContent}`;
    }

    fs.writeFileSync(envPath, envContent, 'utf8');

    // Recreate Prisma client instance to pick up new connection URL
    prisma.recreate();

    res.json({
      success: true,
      message: 'Configuration saved successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `Failed to save configuration: ${error.message}`
    });
  }
});

// POST /api/setup/initialize
router.post('/initialize', async (req, res) => {
  if (isInitializing) {
    return res.status(429).json({ success: false, message: 'Another database initialization is already running.' });
  }

  const { 
    host, port, user, password, database, 
    ownerName, ownerUsername, ownerEmail, ownerPassword, ownerConfirmPassword 
  } = req.body;

  // Validate Owner account fields before starting stream
  if (!ownerName || !ownerName.trim()) {
    return res.status(400).json({ success: false, message: 'Owner Full Name is required.' });
  }
  if (!ownerUsername || !ownerUsername.trim()) {
    return res.status(400).json({ success: false, message: 'Owner Username is required.' });
  }
  if (!ownerEmail || !ownerEmail.trim()) {
    return res.status(400).json({ success: false, message: 'Owner Email is required.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(ownerEmail.trim())) {
    return res.status(400).json({ success: false, message: 'Owner Email must be a valid email address.' });
  }
  if (!ownerPassword || ownerPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Owner Password must be at least 6 characters long.' });
  }
  if (ownerPassword !== ownerConfirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  }

  isInitializing = true;
  let dbPassword = password;
  if (dbPassword === '●●●●●●●●') {
    const existingConfig = parseDatabaseUrl(process.env.DATABASE_URL);
    dbPassword = existingConfig ? existingConfig.password : '';
  }

  // Set headers for streaming response
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Transfer-Encoding', 'chunked');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendProgress = (step, status, message = '') => {
    res.write(JSON.stringify({ step, status, message }) + '\n');
  };

  let connection = null;

  try {
    // ----------------------------------------------------
    // Step 1: Connecting & Creating Database
    // ----------------------------------------------------
    sendProgress('connecting', 'running');
    
    // Connect to MySQL server and ensure DB exists
    connection = await mysql.createConnection({
      host: host || 'localhost',
      port: parseInt(port) || 3306,
      user: user || 'root',
      password: dbPassword || ''
    });

    const targetDb = database || 'hostel';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${targetDb}\`;`);
    await connection.end();
    connection = null;

    // Build DB URL and save config
    const encodedUser = encodeURIComponent(user || 'root');
    const encodedPassword = encodeURIComponent(dbPassword || '');
    const dbUrl = `mysql://${encodedUser}:${encodedPassword}@${host || 'localhost'}:${port || 3306}/${targetDb}`;
    
    process.env.DATABASE_URL = dbUrl;
    
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }
    if (envContent.match(/^DATABASE_URL=/m)) {
      envContent = envContent.replace(/^DATABASE_URL=.*/m, `DATABASE_URL="${dbUrl}"`);
    } else {
      envContent = `DATABASE_URL="${dbUrl}"\n${envContent}`;
    }
    fs.writeFileSync(envPath, envContent, 'utf8');
    
    prisma.recreate();
    sendProgress('connecting', 'success');

    // ----------------------------------------------------
    // Step 2: Generating Prisma Client
    // ----------------------------------------------------
    sendProgress('generating', 'running');
    try {
      await runCmd(['generate']);
      sendProgress('generating', 'success');
    } catch (genErr) {
      throw new Error(`Failed to generate Prisma client: ${genErr.message}`);
    }

    // ----------------------------------------------------
    // Step 3: Applying Schema (Migrate)
    // ----------------------------------------------------
    sendProgress('migrating', 'running');
    try {
      await runCmd(['migrate', 'deploy']);
      sendProgress('migrating', 'success');
    } catch (migrateErr) {
      // Fallback: Run db push
      sendProgress('migrating', 'running', 'Migrate deploy failed, attempting db push...');
      try {
        await runCmd(['db', 'push', '--accept-data-loss']);
        // Regenerate Prisma client after push
        await runCmd(['generate']);
        sendProgress('migrating', 'success');
      } catch (pushErr) {
        throw new Error(`Prisma migration and schema push failed. Error: ${pushErr.message}`);
      }
    }

    // ----------------------------------------------------
    // Step 4: Seeding Database & Creating Owner Account
    // ----------------------------------------------------
    sendProgress('seeding', 'running');
    try {
      // Run seed file
      await runCmd(['prisma/seed.js'], true);
    } catch (seedErr) {
      throw new Error(`Database seeding failed: ${seedErr.message}`);
    }

    sendProgress('seeding', 'running', 'Creating owner account...');
    try {
      const passwordHash = await bcrypt.hash(ownerPassword, 10);
      
      // Delete any existing owner (if re-running setup) to avoid duplicates
      await prisma.admin.deleteMany({
        where: {
          OR: [
            { username: ownerUsername.trim() },
            { email: ownerEmail.trim() },
            { role: 'Owner' }
          ]
        }
      });

      await prisma.admin.create({
        data: {
          username: ownerUsername.trim(),
          passwordHash,
          fullName: ownerName.trim(),
          email: ownerEmail.trim(),
          role: 'Owner',
          isActive: true
        }
      });
      console.log(`[SETUP] Successfully created owner account: ${ownerUsername}`);
      sendProgress('seeding', 'success');
    } catch (ownerErr) {
      throw new Error(`Failed to create Owner account: ${ownerErr.message}`);
    }

    // ----------------------------------------------------
    // Step 5: Completed
    // ----------------------------------------------------
    sendProgress('completed', 'running');
    
    // Connect to database to verify
    await prisma.$connect();
    
    // Clear setup required flag
    global.SETUP_REQUIRED = false;
    
    // Initialize scheduler
    initScheduler();
    
    sendProgress('completed', 'success');
    res.end();

  } catch (error) {
    if (connection) {
      try {
        await connection.end();
      } catch (e) {}
    }
    // Stream error detail back to UI
    res.write(JSON.stringify({ 
      step: 'failed', 
      status: 'failed', 
      message: error.message 
    }) + '\n');
    res.end();
  } finally {
    isInitializing = false;
  }
});

export default router;

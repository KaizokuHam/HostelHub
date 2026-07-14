import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve the path to backend/.env
const envPath = path.resolve(path.join(__dirname, '..', '..', '.env'));

export function generateAndLoadEnv() {
  // 1. Detect whether backend/.env exists. If not, automatically create one.
  if (!fs.existsSync(envPath)) {
    try {
      const randomSecret = crypto.randomBytes(32).toString('hex');
      const defaultContent = `DATABASE_URL=""
JWT_SECRET="${randomSecret}"
PORT=5000
`;
      fs.writeFileSync(envPath, defaultContent, 'utf8');
      console.log(`[ENV] Generated new .env file at: ${envPath}`);
    } catch (err) {
      console.error('[ENV] Failed to automatically create .env file:', err);
    }
  }

  // 2. Load and parse the .env file
  if (fs.existsSync(envPath)) {
    try {
      const content = fs.readFileSync(envPath, 'utf8');
      content.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim();
        // Ignore empty lines and comments
        if (!trimmed || trimmed.startsWith('#')) return;

        const separatorIndex = trimmed.indexOf('=');
        if (separatorIndex !== -1) {
          const key = trimmed.slice(0, separatorIndex).trim();
          let value = trimmed.slice(separatorIndex + 1).trim();

          // Remove surrounding quotes if present (both double and single quotes)
          if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
          ) {
            value = value.slice(1, -1);
          }

          process.env[key] = value;
        }
      });
    } catch (err) {
      console.error('[ENV] Failed to load .env file:', err);
    }
  }

  // 3. Ensure JWT_SECRET is populated (self-heal missing JWT_SECRET)
  if (!process.env.JWT_SECRET) {
    try {
      const randomSecret = crypto.randomBytes(32).toString('hex');
      process.env.JWT_SECRET = randomSecret;
      
      let envContent = '';
      if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
      }
      
      if (envContent.match(/^JWT_SECRET=/m)) {
        envContent = envContent.replace(/^JWT_SECRET=.*/m, `JWT_SECRET="${randomSecret}"`);
      } else {
        envContent += `\nJWT_SECRET="${randomSecret}"\n`;
      }
      fs.writeFileSync(envPath, envContent, 'utf8');
      console.log('[ENV] Repaired missing JWT_SECRET in .env.');
    } catch (err) {
      console.error('[ENV] Failed to repair missing JWT_SECRET:', err);
    }
  }
}

// Execute on import
generateAndLoadEnv();

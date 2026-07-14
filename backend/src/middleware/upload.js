import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure directories exist
// For Electron readiness, we allow overriding the base storage path
const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
const photosDir = path.join(baseStoragePath, 'photos');
const documentsDir = path.join(baseStoragePath, 'documents');
fs.mkdirSync(photosDir, { recursive: true });
fs.mkdirSync(documentsDir, { recursive: true });

// Shared storage config generator
const createStorage = (destPath) => multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, destPath);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // Extract and sanitize extension (alphanumeric only)
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    cb(null, uniqueSuffix + ext);
  }
});

// Photo upload (5MB max, images only)
export const photoUpload = multer({
  storage: createStorage(photosDir),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only JPG, PNG and WEBP are allowed for photos!'));
  }
});

// Document upload (10MB max, docs + images)
export const documentUpload = multer({
  storage: createStorage(documentsDir),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only PDF, JPG, PNG and WEBP are allowed for documents!'));
  }
});

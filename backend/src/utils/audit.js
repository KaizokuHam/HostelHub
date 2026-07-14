import prisma from './prisma.js';
import logger from './logger.js';

export async function logAudit(action, adminName, details, affectedRecord = null, oldValue = null, newValue = null) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        adminName: adminName || 'System',
        details: typeof details === 'object' ? JSON.stringify(details) : details,
        affectedRecord,
        oldValue: typeof oldValue === 'object' ? JSON.stringify(oldValue) : oldValue,
        newValue: typeof newValue === 'object' ? JSON.stringify(newValue) : newValue,
      }
    });
  } catch (err) {
    // We intentionally don't throw to prevent audit logging from breaking main workflows, 
    // but we log it to console.
    logger.error('Audit Log failed to write:', err.message);
  }
}

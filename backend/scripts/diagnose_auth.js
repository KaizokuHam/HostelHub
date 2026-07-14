import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function run() {
  // Step 1: Query admin table
  const admins = await prisma.admin.findMany({
    select: {
      id: true,
      username: true,
      role: true,
      isActive: true,
      lockedUntil: true,
      failedAttempts: true,
      lastLogin: true
    }
  });
  console.log('=== ADMIN ACCOUNTS ===');
  console.log(JSON.stringify(admins, null, 2));

  // Step 2: Reset password for the Owner account
  const newPassword = 'admin123';
  const hash = await bcrypt.hash(newPassword, 10);
  
  const updated = await prisma.admin.update({
    where: { username: 'admin' },
    data: {
      passwordHash: hash,
      failedAttempts: 0,
      lockedUntil: null
    }
  });
  console.log('\n=== PASSWORD RESET ===');
  console.log('Updated user:', updated.username, '| role:', updated.role, '| isActive:', updated.isActive);

  // Step 3: Verify bcrypt comparison works
  const freshAdmin = await prisma.admin.findUnique({ where: { username: 'admin' } });
  const match = await bcrypt.compare('admin123', freshAdmin.passwordHash);
  console.log('\n=== BCRYPT VERIFY ===');
  console.log('bcrypt.compare("admin123", storedHash) =>', match);

  await prisma.$disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });

import bcrypt from 'bcryptjs';
import prisma from '../src/utils/prisma.js';

async function resetAdmin() {
  try {
    const username = 'admin';
    const password = 'admin123';
    const role = 'Owner';
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Look for existing Owner
    const existingOwner = await prisma.admin.findFirst({
      where: { role: 'Owner' }
    });
    
    if (existingOwner) {
      // Update Owner
      await prisma.admin.update({
        where: { id: existingOwner.id },
        data: {
          username,
          passwordHash,
          isActive: true,
          failedAttempts: 0,
          lockedUntil: null,
          updatedAt: new Date()
        }
      });
    } else {
      // Create new Owner
      await prisma.admin.create({
        data: {
          username,
          passwordHash,
          role,
          isActive: true,
          failedAttempts: 0,
          lockedUntil: null,
          fullName: 'Development Owner'
        }
      });
    }
    
    console.log('====================================');
    console.log('Admin account reset successfully.');
    console.log(`Username: ${username}`);
    console.log(`Password: ${password}`);
    console.log(`Role: ${role}`);
    console.log('====================================');
    
    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error resetting admin account:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

resetAdmin();

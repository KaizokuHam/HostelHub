import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Seed default settings if they don't exist
  const settingsCount = await prisma.settings.count();
  if (settingsCount === 0) {
    console.log('🌱 Seeding default settings...');
    await prisma.settings.create({
      data: {
        id: 1,
        hostelName: 'My Hostel',
        currency: 'INR',
        theme: 'light'
      }
    });
    console.log('✅ Default settings seeded');
  } else {
    console.log('ℹ️ Settings already exist. Skipping...');
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


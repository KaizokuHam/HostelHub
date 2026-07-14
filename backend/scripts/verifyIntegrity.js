import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkIntegrity(repairMode = false) {
  console.log('Starting Data Integrity Verification...');
  console.log(`Repair Mode: ${repairMode ? 'ENABLED' : 'DISABLED'}\n`);

  let errorsFound = 0;
  let repairsMade = 0;

  try {
    // 1. Check duplicate admission numbers
    const students = await prisma.student.findMany({ select: { admissionNumber: true, id: true, active: true } });
    const admnMap = {};
    for (const s of students) {
      if (s.admissionNumber) {
        if (!admnMap[s.admissionNumber]) admnMap[s.admissionNumber] = [];
        admnMap[s.admissionNumber].push(s.id);
      }
    }
    
    for (const [admn, ids] of Object.entries(admnMap)) {
      if (ids.length > 1) {
        console.error(`[ERROR] Duplicate Admission Number found: ${admn} (IDs: ${ids.join(', ')})`);
        errorsFound++;
      }
    }

    // 2. Check bed occupancy matches active student presence
    const beds = await prisma.bed.findMany({
      include: { student: true }
    });
    
    for (const bed of beds) {
      const hasActiveStudent = bed.student && bed.student.active;
      
      // Check occupied state
      if (hasActiveStudent && !bed.occupied) {
        console.warn(`[WARNING] Bed ${bed.id} has an active student but occupied is false.`);
        if (repairMode) {
          await prisma.bed.update({ where: { id: bed.id }, data: { occupied: true } });
          console.log(`  -> [REPAIR] Set occupied=true for bed ${bed.id}`);
          repairsMade++;
        }
      } else if (!hasActiveStudent && bed.occupied) {
        console.warn(`[WARNING] Bed ${bed.id} is marked occupied but has no active student.`);
        if (repairMode) {
          await prisma.bed.update({ where: { id: bed.id }, data: { occupied: false } });
          console.log(`  -> [REPAIR] Set occupied=false for bed ${bed.id}`);
          repairsMade++;
        }
      }
    }

    // 4. Room total beds mismatch
    const rooms = await prisma.room.findMany({
      include: { beds: true }
    });
    
    for (const room of rooms) {
      if (room.beds.length !== room.totalBeds) {
        console.error(`[ERROR] Room ${room.roomNumber} totalBeds (${room.totalBeds}) does not match actual beds count (${room.beds.length})`);
        errorsFound++;
        if (repairMode) {
          await prisma.room.update({ where: { id: room.id }, data: { totalBeds: room.beds.length } });
          console.log(`  -> [REPAIR] Synced totalBeds for room ${room.roomNumber} to ${room.beds.length}`);
          repairsMade++;
        }
      }
    }

    // Summary
    console.log('\n--- Integrity Check Complete ---');
    console.log(`Errors Found: ${errorsFound}`);
    console.log(`Repairs Made: ${repairsMade}`);

    if (errorsFound > 0 && !repairMode) {
      console.log('\nRun with --repair to attempt safe fixes.');
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal error during integrity check:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

const isRepair = process.argv.includes('--repair');
checkIntegrity(isRepair);

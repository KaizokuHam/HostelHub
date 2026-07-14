import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runCleanup() {
  const isFixMode = process.argv.includes('--fix');

  console.log('=============================================');
  console.log('       HOSTEL DATABASE CLEANUP AUDIT         ');
  console.log('=============================================');
  console.log(`Mode: ${isFixMode ? 'FIX (Applying repairs)' : 'SCAN ONLY (No changes will be made)'}`);
  console.log('---------------------------------------------\n');

  let issuesFound = 0;
  let issuesFixed = 0;

  try {
    // 1. Check beds incorrectly marked occupied (no active student)
    console.log('[1/6] Scanning for orphaned occupied beds...');
    const orphanedBeds = await prisma.bed.findMany({
      where: {
        occupied: true,
        student: null
      }
    });

    if (orphanedBeds.length > 0) {
      console.log(`  ❌ Found ${orphanedBeds.length} bed(s) marked occupied with no student.`);
      issuesFound += orphanedBeds.length;
      for (const bed of orphanedBeds) {
        console.log(`     - Bed ID: ${bed.bedId} (Internal ID: ${bed.id})`);
        if (isFixMode) {
          await prisma.bed.update({
            where: { id: bed.id },
            data: { occupied: false }
          });
          console.log(`       ✅ Fixed: Marked bed ${bed.bedId} as vacant.`);
          issuesFixed++;
        }
      }
    } else {
      console.log('  ✅ No orphaned beds found.');
    }

    // 2. Check beds marked vacant but have a student
    console.log('\n[2/6] Scanning for occupied beds marked as vacant...');
    const phantomBeds = await prisma.bed.findMany({
      where: {
        occupied: false,
        student: { isNot: null }
      },
      include: { student: true }
    });

    if (phantomBeds.length > 0) {
      console.log(`  ❌ Found ${phantomBeds.length} bed(s) marked vacant but assigned to a student.`);
      issuesFound += phantomBeds.length;
      for (const bed of phantomBeds) {
        console.log(`     - Bed ID: ${bed.bedId} assigned to Student ID: ${bed.student.id}`);
        if (isFixMode) {
          await prisma.bed.update({
            where: { id: bed.id },
            data: { occupied: true }
          });
          console.log(`       ✅ Fixed: Marked bed ${bed.bedId} as occupied.`);
          issuesFixed++;
        }
      }
    } else {
      console.log('  ✅ No occupied beds marked as vacant.');
    }

    // 3. Students with invalid room/bed assignments
    console.log('\n[3/6] Scanning for students with incomplete room/bed assignments...');
    const invalidStudents = await prisma.student.findMany({
      where: {
        OR: [
          { roomId: { not: null }, bedId: null },
          { roomId: null, bedId: { not: null } }
        ]
      }
    });

    if (invalidStudents.length > 0) {
      console.log(`  ❌ Found ${invalidStudents.length} student(s) with partial assignments.`);
      issuesFound += invalidStudents.length;
      for (const student of invalidStudents) {
        console.log(`     - Student ID: ${student.id} (${student.name}) - Room: ${student.roomId}, Bed: ${student.bedId}`);
        if (isFixMode) {
          await prisma.student.update({
            where: { id: student.id },
            data: { roomId: null, bedId: null }
          });
          console.log(`       ✅ Fixed: Cleared partial assignment for student ${student.id}.`);
          issuesFixed++;
        }
      }
    } else {
      console.log('  ✅ All student room/bed assignments are consistent.');
    }

    // 4. Missing joining dates for active students
    console.log('\n[4/6] Scanning for active students missing joining dates...');
    const missingJoinDate = await prisma.student.findMany({
      where: {
        active: true,
        joiningDate: null
      }
    });

    if (missingJoinDate.length > 0) {
      console.log(`  ❌ Found ${missingJoinDate.length} active student(s) missing joining dates.`);
      issuesFound += missingJoinDate.length;
      for (const student of missingJoinDate) {
        console.log(`     - Student ID: ${student.id} (${student.name})`);
        if (isFixMode) {
          await prisma.student.update({
            where: { id: student.id },
            data: { joiningDate: student.createdAt }
          });
          console.log(`       ✅ Fixed: Set joining date to createdAt for student ${student.id}.`);
          issuesFixed++;
        }
      }
    } else {
      console.log('  ✅ All active students have joining dates.');
    }

    // 5. Missing leaving dates for inactive students
    console.log('\n[5/6] Scanning for inactive students missing leaving dates...');
    const missingLeaveDate = await prisma.student.findMany({
      where: {
        active: false,
        leavingDate: null
      }
    });

    if (missingLeaveDate.length > 0) {
      console.log(`  ❌ Found ${missingLeaveDate.length} inactive student(s) missing leaving dates.`);
      issuesFound += missingLeaveDate.length;
      for (const student of missingLeaveDate) {
        console.log(`     - Student ID: ${student.id} (${student.name})`);
        if (isFixMode) {
          await prisma.student.update({
            where: { id: student.id },
            data: { leavingDate: student.updatedAt }
          });
          console.log(`       ✅ Fixed: Set leaving date to updatedAt for student ${student.id}.`);
          issuesFixed++;
        }
      }
    } else {
      console.log('  ✅ All inactive students have leaving dates.');
    }

    // 6. Duplicate MonthlyFees (Same month/year/studentName with null studentId)
    console.log('\n[6/6] Scanning for duplicate MonthlyFees records...');
    const fees = await prisma.monthlyFees.findMany({
      where: { studentId: null },
      orderBy: { createdAt: 'asc' }
    });

    const feeMap = new Map();
    const duplicates = [];
    
    for (const fee of fees) {
      const key = `${fee.month}-${fee.year}-${fee.studentName.toLowerCase()}`;
      if (feeMap.has(key)) {
        duplicates.push(fee.id);
      } else {
        feeMap.set(key, fee.id);
      }
    }

    if (duplicates.length > 0) {
      console.log(`  ❌ Found ${duplicates.length} duplicate disconnected fee record(s).`);
      issuesFound += duplicates.length;
      for (const id of duplicates) {
        console.log(`     - Duplicate Fee Record ID: ${id}`);
      }
      if (isFixMode) {
        await prisma.monthlyFees.deleteMany({
          where: { id: { in: duplicates } }
        });
        console.log(`       ✅ Fixed: Deleted ${duplicates.length} duplicate fee records.`);
        issuesFixed += duplicates.length;
      }
    } else {
      console.log('  ✅ No duplicate disconnected fee records found.');
    }

    console.log('\n=============================================');
    console.log(`                 SUMMARY                     `);
    console.log('=============================================');
    console.log(`Total Issues Found : ${issuesFound}`);
    console.log(`Total Issues Fixed : ${issuesFixed}`);
    if (issuesFound > 0 && !isFixMode) {
      console.log('\nRun `node scripts/db_cleanup.js --fix` to apply repairs.');
    } else if (isFixMode) {
      console.log('\nAll identified issues have been repaired.');
    }
    console.log('=============================================\n');

  } catch (error) {
    console.error('An error occurred during cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runCleanup();

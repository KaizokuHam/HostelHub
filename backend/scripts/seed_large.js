import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedLarge() {
  console.log('Starting large dataset simulation...');
  
  const roomCount = await prisma.room.count();
  if (roomCount < 300) {
    const roomsToCreate = 300 - roomCount;
    const roomData = [];
    for (let i = 0; i < roomsToCreate; i++) {
      roomData.push({
        roomNumber: 1000 + i,
        roomName: `Standard Room ${1000 + i}`,
        totalBeds: 2
      });
    }
    await prisma.room.createMany({ data: roomData });
    console.log(`Created ${roomsToCreate} rooms.`);
  }

  const allRooms = await prisma.room.findMany({ take: 300 });
  const allBeds = await prisma.bed.count();
  if (allBeds < 600) {
    const bedsData = [];
    for (const room of allRooms) {
      bedsData.push({ roomId: room.id, bedLabel: 'A', bedId: `${room.roomNumber}-A`, monthlyCharge: 5000, occupied: false });
      bedsData.push({ roomId: room.id, bedLabel: 'B', bedId: `${room.roomNumber}-B`, monthlyCharge: 5000, occupied: false });
    }
    await prisma.bed.createMany({ data: bedsData, skipDuplicates: true });
    console.log('Created beds for all rooms.');
  }

  const studentCount = await prisma.student.count();
  if (studentCount < 2000) {
    const studentsToCreate = 2000 - studentCount;
    const studentData = [];
    for (let i = 0; i < studentsToCreate; i++) {
      studentData.push({
        name: `Student ${i}`,
        admissionNumber: `ADM${20000 + i}`,
        mobile: `987654${(1000 + i).toString().substring(0, 4)}`,
        active: true,
        joiningDate: new Date()
      });
    }
    // We create in chunks to avoid max placeholder limits
    const chunkSize = 500;
    for (let i = 0; i < studentData.length; i += chunkSize) {
      await prisma.student.createMany({ data: studentData.slice(i, i + chunkSize) });
    }
    console.log(`Created ${studentsToCreate} students.`);
  }

  const allStudents = await prisma.student.findMany({ select: { id: true } });
  
  const feeCount = await prisma.monthlyFees.count();
  if (feeCount < 10000) {
    const feesToCreate = 10000 - feeCount;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
    const feeData = [];
    
    // Generate up to 10,000 fees without duplicates
    let created = 0;
    for (const student of allStudents) {
      for (const month of months) {
        if (created >= feesToCreate) break;
        feeData.push({
          studentId: student.id,
          studentName: `Student`,
          month: month,
          year: 2026,
          roomRentSnapshot: 5000,
          totalAmount: 5000,
          paymentReceived: 5000
        });
        created++;
      }
      if (created >= feesToCreate) break;
    }
    
    const chunkSize = 1000;
    for (let i = 0; i < feeData.length; i += chunkSize) {
      await prisma.monthlyFees.createMany({ 
        data: feeData.slice(i, i + chunkSize),
        skipDuplicates: true
      });
    }
    console.log(`Created ${feeData.length} fees.`);
  }

  const allFees = await prisma.monthlyFees.findMany({ select: { id: true }, take: 10000 });
  const paymentCount = await prisma.paymentTransaction.count();
  if (paymentCount < 25000) {
    const paymentsToCreate = 25000 - paymentCount;
    const paymentData = [];
    for (let i = 0; i < paymentsToCreate; i++) {
      const randomFee = allFees[Math.floor(Math.random() * allFees.length)];
      paymentData.push({
        monthlyFeeId: randomFee.id,
        amount: 1000,
        paymentMode: 'Cash',
        receiptNumber: `REC-${Date.now()}-${i}`
      });
    }
    const chunkSize = 2000;
    for (let i = 0; i < paymentData.length; i += chunkSize) {
      await prisma.paymentTransaction.createMany({ data: paymentData.slice(i, i + chunkSize) });
    }
    console.log(`Created ${paymentsToCreate} payments.`);
  }

  console.log('Seed Large complete.');
  process.exit(0);
}

seedLarge().catch(e => {
  console.error(e);
  process.exit(1);
});

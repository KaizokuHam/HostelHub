import prisma from './prisma.js';

const MONTH_MAP = {
  January: 0, February: 1, March: 2, April: 3, May: 4, June: 5,
  July: 6, August: 7, September: 8, October: 9, November: 10, December: 11
};

export function getMonthDateRange(month, year) {
  const monthIndex = MONTH_MAP[month];
  if (monthIndex === undefined) throw new Error(`Invalid month name: ${month}`);
  const yearInt = parseInt(year);
  
  // Boundary calculations: UTC 00:00:00 to 23:59:59
  const startOfMonth = new Date(Date.UTC(yearInt, monthIndex, 1, 0, 0, 0, 0));
  const endOfMonth = new Date(Date.UTC(yearInt, monthIndex + 1, 0, 23, 59, 59, 999));
  
  return { startOfMonth, endOfMonth };
}

export function isStudentEligible(student, startOfMonth, endOfMonth) {
  // Use joiningDate or fall back to createdAt (system creation date)
  const joinDate = student.joiningDate ? new Date(student.joiningDate) : new Date(student.createdAt);
  const leaveDate = student.leavingDate ? new Date(student.leavingDate) : null;
  
  // 1. Joining date must be on or before the end of the month
  const joinedBeforeOrDuring = joinDate <= endOfMonth;
  // 2. Leaving date must be null OR on or after the start of the month
  const leftAfterOrDuring = leaveDate === null || leaveDate >= startOfMonth;
  
  return joinedBeforeOrDuring && leftAfterOrDuring;
}

export function calculateTotals(fees, electricityBill, extraBills, paymentReceived) {
  // Strict non-negative constraints
  const safeFees = Math.max(0, parseFloat(fees) || 0);
  const safeElec = Math.max(0, parseFloat(electricityBill) || 0);
  const safeExtra = Math.max(0, parseFloat(extraBills) || 0);
  const safePayment = Math.max(0, parseFloat(paymentReceived) || 0);

  const totalAmount = safeFees + safeElec + safeExtra;
  const dueAmount = totalAmount - safePayment;

  return {
    fees: safeFees,
    electricityBill: safeElec,
    extraBills: safeExtra,
    paymentReceived: safePayment,
    totalAmount,
    dueAmount
  };
}

export function createFeeSnapshot(student, month, yearInt) {
  const rentAmount = student.bed ? student.bed.monthlyCharge : (student.monthlyFee || 0);
  
  return {
    studentId: student.id,
    studentName: student.name,
    studentSerialNumber: student.id,
    month,
    year: yearInt,
    
    // Snapshots
    roomNumber: student.room ? student.room.roomNumber : null,
    roomName: student.room ? student.room.roomName : null,
    bedId: student.bed ? student.bed.bedId : null,
    bedLabel: student.bed ? student.bed.bedLabel : null,
    joiningDate: student.joiningDate || student.createdAt,
    leavingDate: student.leavingDate || null,
    roomRentSnapshot: rentAmount,
    
    // Calculations
    ...calculateTotals(rentAmount, 0, 0, 0)
  };
}

export async function isMonthLocked(month, year) {
  const lock = await prisma.monthLock.findUnique({
    where: { month_year: { month, year: parseInt(year) } },
  });
  return !!lock?.locked;
}

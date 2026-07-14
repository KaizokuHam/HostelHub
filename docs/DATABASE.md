# Database Reference Documentation

This document describes the database design of the Hostel Management System, implemented in MySQL and queried using Prisma ORM.

---

## 1. Database Schema Configurations

The schema is defined in [schema.prisma](file:///c:/Users/HP/OneDrive/Desktop/hostel/backend/prisma/schema.prisma). It uses the **MySQL provider** and points to the `DATABASE_URL` environment variable.

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

---

## 2. Table Definitions & Models

### `Admin`
Stores authentication, authorization, and security logs for administrator accounts.
- **Fields:**
  - `id` (Int, PK): Auto-incremented ID.
  - `username` (String, Unique): Admin email or login identifier.
  - `passwordHash` (String): Salted bcrypt hash.
  - `role` (String, default: "Manager"): Security level (`Owner`, `Manager`, `Accountant`, `Receptionist`).
  - `isActive` (Boolean): Access suspension control.
  - `failedAttempts` / `lockedUntil`: Security logic for brute-force mitigation.

### `Room`
Stores physical room definitions.
- **Fields:**
  - `id` (Int, PK).
  - `roomNumber` (Int, Unique): The hostel room number (e.g. 101).
  - `roomName` (String, Optional).
  - `totalBeds` (Int): Maximum student capacity of this room.
- **Relations:**
  - Has a one-to-many relationship with `Bed`.
  - Has a one-to-many relationship with `Student`.

### `Bed`
Stores specific bed assignments within rooms.
- **Fields:**
  - `id` (Int, PK).
  - `roomId` (Int, FK): References `Room.id`. Cascades on room delete.
  - `bedLabel` (String): "A", "B", etc.
  - `bedId` (String, Unique): E.g. "101-A", formatted dynamically as `<roomNumber>-<bedLabel>`.
  - `monthlyCharge` (Float): Base price.
  - `occupied` (Boolean): Tracks occupancy status.

### `Student`
Stores demographic, contact, and check-in status of students.
- **Fields:**
  - `id` (Int, PK).
  - `name` (String): Indexed for search speed.
  - `admissionNumber` (String, Unique): Custom student ID.
  - `mobile` / `emergencyContact` (String).
  - `roomId` / `bedId` (FK, Nullable): Reference to assigned room/bed. `bedId` is Unique to prevent double assignment.
  - `previousRoomNumber` / `previousBedId`: Historic references stored when checkouts happen.
  - `active` (Boolean): Soft-delete flag.
- **Indexes:**
  - `@@index([name])` for search optimization.
  - `@@index([admissionNumber])` for code search.

### `MonthlyFees`
Represents generated monthly dues.
- **Fields:**
  - `id` (Int, PK).
  - `studentId` (Int, FK, SetNull on student deletion).
  - `month` / `year` (String/Int): Billing period.
  - `fees` / `electricityBill` / `extraBills` / `totalAmount`: Price breakdown.
  - `paymentReceived` / `dueAmount`: Payment status tracking.
- **Constraints:**
  - `@@unique([studentId, month, year])`: Ensures a student is billed only once per month.

### `PaymentTransaction`
Records transactional history for auditing and PDF generation.
- **Fields:**
  - `id` (Int, PK).
  - `monthlyFeeId` (Int, FK): References `MonthlyFees.id`. Cascades on deletion.
  - `amount` (Float): Transacted payment.
  - `paymentMode` (String): `Cash`, `UPI`, `Card`, `NetBanking`.
  - `receiptNumber` (String, Unique): E.g. `REC-2026-00045`.

### `MonthLock`
Locks financial months to prevent back-dated alterations.
- **Fields:**
  - `id` (Int, PK).
  - `month` / `year` (String/Int): Unique identifier.
  - `locked` (Boolean): Prevents modification.

### `Settings`
Holds hostel business rules, branding details, and parameters.
- **Fields:**
  - `id` (Int, PK, default: 1).
  - `hostelName` (String).
  - `receiptPrefix` (String, default: "REC").
  - `currency` (String, default: "INR").
  - `financialYear` (String).

---

## 3. Auditing & Safety Abstractions

### `AuditLog`
Saves action snapshots for security auditing.
- **Fields:**
  - `id` (Int, PK).
  - `action` (String): Action category (e.g. `CREATE_STUDENT`, `RECORD_PAYMENT`).
  - `adminName` (String): Creator.
  - `details` / `oldValue` / `newValue` (Text).

### `TimelineEvent`
Tracks check-in/checkout timelines for history plotting.
- **Fields:**
  - `id` (Int, PK).
  - `studentId` (FK) / `roomId` (FK).
  - `eventType` (String): `ADMISSION`, `CHECKOUT`, `TRANSFER`.
  - `description` (String).

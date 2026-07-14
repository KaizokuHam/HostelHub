# Request Flow Guide

This document describes the request-response lifecycles of core operations inside the Hostel Management System using sequence diagrams.

---

## 1. Student Admission & Bed Assignment Flow

When a user registers a new student using the **Admission Wizard**:
1. Client submits student details (name, contact, assigned `roomId`, and `bedId`).
2. Server validates that the bed exists and is not already occupied.
3. Server executes a database transaction:
   - Creates the `Student` record.
   - Marks the `Bed` as occupied (`occupied: true`).
   - Inserts a checkout/check-in entry in `TimelineEvent`.
   - Logs an audit entry in `AuditLog`.

```mermaid
sequenceDiagram
    autonumber
    actor User as Owner / Manager
    participant Client as React SPA (Vite)
    participant Server as Express API Server
    participant DB as MySQL Database

    User->>Client: Complete Admission Form
    Client->>Server: POST /api/students (payload + JWT token)
    Note over Server: Middleware verifies JWT<br/>Checks if Bed occupied
    
    rect rgb(30, 41, 59)
        Note over Server,DB: Database Transaction Start
        Server->>DB: Check if Bed is occupied
        DB-->>Server: occupied = false
        Server->>DB: Insert Student record
        DB-->>Server: Student ID generated
        Server->>DB: Update Bed: occupied = true, studentId = Student ID
        DB-->>Server: Success
        Server->>DB: Insert TimelineEvent & AuditLog
        DB-->>Server: Success
        Note over Server,DB: Database Transaction Commit
    end
    
    Server-->>Client: 201 Created (Student data)
    Client-->>User: Display Admission Success Toast
```

---

## 2. Monthly Fee Generation Flow

At the beginning of each month, the administrator generates invoices for all active students:
1. Client requests fee generation for a specific month and year.
2. Server queries all active students (`active: true`) who have a bed assignment.
3. For each student, the server checks if a fee record already exists for that month/year (preventing double billing).
4. Server creates a `MonthlyFees` record capturing a snapshot of the student's current room/bed charges, electricity, and custom extras.

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant Client as React SPA (Vite)
    participant Server as Express API Server
    participant DB as MySQL Database

    Admin->>Client: Click "Generate Monthly Fees"
    Client->>Server: POST /api/fees/generate (month, year)
    Server->>DB: Query active students with room/bed assignments
    DB-->>Server: List of Students
    
    loop For each active student
        Server->>DB: Check if MonthlyFees exists (studentId, month, year)
        DB-->>Server: Boolean
        alt No fee record exists
            Server->>DB: Insert MonthlyFees (snapshot monthly rent)
            DB-->>Server: Success
        end
    end
    
    Server-->>Client: 200 OK (count of generated invoices)
    Client-->>Admin: Show Success Toast (e.g. "Generated 45 fees")
```

---

## 3. Record Payment & Receipt Generation Flow

When a student pays their monthly dues:
1. User enters the payment amount and mode (Cash, UPI, Card) in the `PaymentModal`.
2. Server verifies the fee record exists and that the paid amount does not exceed the total due amount.
3. Server executes a database transaction:
   - Inserts a new `PaymentTransaction` record.
   - Generates a unique, sequential receipt number (e.g. `REC-2026-00045`).
   - Updates `MonthlyFees` (adds to `paymentReceived`, reduces `dueAmount`).
   - Automatically generates a PDF receipt using `pdfkit` and stores it in `backend/uploads/receipts/`.
   - Adds an `AuditLog` entry.

```mermaid
sequenceDiagram
    autonumber
    actor User as Owner / Manager
    participant Client as React SPA (Vite)
    participant Server as Express API Server
    participant PDF as PDFKit Generator
    participant DB as MySQL Database

    User->>Client: Enters Payment (₹4,500 via UPI)
    Client->>Server: POST /api/payments (monthlyFeeId, amount, paymentMode)
    
    rect rgb(30, 41, 59)
        Note over Server,DB: Database Transaction Start
        Server->>DB: Insert PaymentTransaction
        DB-->>Server: Transaction ID
        Server->>DB: Update MonthlyFees: paymentReceived += 4500, dueAmount -= 4500
        DB-->>Server: Success
        Server->>DB: Insert AuditLog
        DB-->>Server: Success
        Note over Server,DB: Database Transaction Commit
    end

    Server->>PDF: Generate PDF Receipt (receiptNumber)
    PDF-->>Server: Write Receipt PDF to disk
    
    Server-->>Client: 200 OK (Transaction details + PDF path)
    Client->>User: Automatically download Receipt PDF
    Client-->>User: Refresh Fees List UI
```

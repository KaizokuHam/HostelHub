# Database Entity-Relationship Diagram

This log documents the schemas, relations, constraints, and indexes of the MySQL database using Prisma ORM notation and a Mermaid Entity-Relationship (ER) diagram.

## Database ER Diagram

```mermaid
erDiagram
    Admin {
        int id PK
        string username UK
        string passwordHash
        string fullName
        string email UK
        string role
        boolean isActive
        datetime lastLogin
        int failedAttempts
        datetime lockedUntil
        datetime createdAt
        datetime updatedAt
    }

    Room {
        int id PK
        int roomNumber UK
        string roomName
        int totalBeds
        string description
        datetime createdAt
        datetime updatedAt
    }

    Bed {
        int id PK
        int roomId FK
        string bedLabel
        string bedId UK
        float monthlyCharge
        boolean occupied
    }

    Student {
        int id PK
        string name
        string admissionNumber UK
        string fatherName
        string mobile
        string emergencyContact
        string college
        string course
        string year
        string address
        datetime joiningDate
        datetime leavingDate
        float monthlyFee
        float securityDeposit
        string description
        string remarks
        string photoPath
        int roomId FK
        int bedId FK "unique"
        int previousRoomNumber
        string previousBedId
        boolean active
        datetime createdAt
        datetime updatedAt
    }

    Document {
        int id PK
        int studentId FK
        string originalName
        string fileName
        string fileType
        int fileSize
        string filePath
        datetime uploadDate
    }

    MonthlyFees {
        int id PK
        int studentId FK
        string studentName
        string month
        int year
        float fees
        float electricityBill
        float extraBills
        float totalAmount
        float paymentReceived
        float dueAmount
        int roomNumber
        string bedId
        int studentSerialNumber
        string roomName
        string bedLabel
        datetime joiningDate
        datetime leavingDate
        float roomRentSnapshot
        datetime createdAt
        datetime updatedAt
    }

    MonthLock {
        int id PK
        string month
        int year
        boolean locked
        string lockedBy
        datetime lockedAt
        string remarks
        datetime createdAt
        datetime updatedAt
    }

    PaymentTransaction {
        int id PK
        int monthlyFeeId FK
        float amount
        string paymentMode
        string receiptNumber UK
        datetime paymentDate
        string remarks
        string createdBy
        datetime createdAt
    }

    Settings {
        int id PK "default=1"
        string hostelName
        string ownerName
        string address
        string phone
        string email
        string logoUrl
        string receiptPrefix
        string currency
        string financialYear
        string theme
        string accentColor
        string sidebarColor
        string backupPath
        string uploadPath
        datetime createdAt
        datetime updatedAt
    }

    License {
        int id PK "default=1"
        string licenseKey
        string customerName
        string hostelName
        datetime activatedOn
        datetime expiry
        string status
        string version
        datetime createdAt
        datetime updatedAt
    }

    AuditLog {
        int id PK
        string action
        string adminName
        string details
        string affectedRecord
        string oldValue
        string newValue
        datetime timestamp
    }

    TimelineEvent {
        int id PK
        int studentId FK
        int roomId FK
        string eventType
        string description
        datetime timestamp
    }

    Notification {
        int id PK
        string type
        string message
        boolean isRead
        datetime createdAt
    }

    %% Relations
    Room ||--o{ Bed : "has beds"
    Room ||--o{ Student : "occupying students"
    Bed |o--|o Student : "assigned student"
    Student ||--o{ Document : "submits docs"
    Student ||--o{ MonthlyFees : "accumulates fees"
    Student ||--o{ TimelineEvent : "logs events"
    Room ||--o{ TimelineEvent : "logs events"
    MonthlyFees ||--o{ PaymentTransaction : "receives payments"
```

## Key Relationships & Cascade Behaviors

1. **Room & Bed (One-to-Many):**
   - A `Room` can contain multiple `Beds`.
   - When a `Room` is deleted, its child `Beds` are automatically deleted via `onDelete: Cascade`.

2. **Bed & Student (One-to-One):**
   - A `Bed` can be assigned to at most one active `Student` (`bedId` is unique in the `Student` model).
   - If a student check out or gets deleted, the `Bed`'s `occupied` flag is updated, and the relation is cleared.

3. **Student & Document (One-to-Many):**
   - A `Student` can have multiple uploaded verification `Documents`.
   - Deleting a student cascades and deletes their document records from the database.

4. **MonthlyFees & PaymentTransaction (One-to-Many):**
   - A generated monthly fee can receive multiple partial payments (`PaymentTransaction`).
   - Deletion of a fee record cascades and removes all associated receipt transactions.

# API Reference Documentation

This document describes all API endpoints exposed by the backend server of the Hostel Management System. 

All API routes are prefixed with `/api`. Protected routes require a valid JSON Web Token (JWT) sent via the `Authorization` header as: `Authorization: Bearer <JWT_TOKEN>`.

---

## 1. Setup & Installation Enpoints

### `GET /api/setup/status`
Checks if the database is initialized and if an admin of role `Owner` is registered.
- **Access:** Public
- **Response:**
  ```json
  {
    "success": true,
    "dbConnected": true,
    "adminExists": false,
    "message": "Database connected, but no admin user"
  }
  ```

### `POST /api/setup/initialize`
Creates the MySQL database (if it doesn't exist) and runs Prisma schema migrations.
- **Access:** Public
- **Request Body:**
  ```json
  {
    "dbUser": "root",
    "dbPassword": "password",
    "dbName": "hostel"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Database created and migrated successfully.",
    "logs": "..."
  }
  ```

### `POST /api/setup/seed`
Creates the primary Owner account and initial system settings.
- **Access:** Public
- **Request Body:**
  ```json
  {
    "name": "Admin Owner",
    "email": "owner@hostel.com",
    "password": "secure_password"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Admin seeded and system ready."
  }
  ```

---

## 2. Authentication

### `POST /api/auth/login`
Authenticates admin users and returns a JWT token.
- **Access:** Public
- **Request Body:**
  ```json
  {
    "username": "owner@hostel.com",
    "password": "secure_password"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "token": "eyJhbGciOi...",
    "admin": {
      "id": 1,
      "username": "owner@hostel.com",
      "role": "Owner",
      "fullName": "Admin Owner"
    }
  }
  ```

### `GET /api/auth/me`
Retrieves details of the currently logged-in administrator.
- **Access:** Protected (Manager, Owner, Accountant, Receptionist)
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "username": "owner@hostel.com",
      "fullName": "Admin Owner",
      "role": "Owner"
    }
  }
  ```

---

## 3. Rooms

### `GET /api/rooms`
Lists all rooms, including bed layout details and occupied status.
- **Access:** Protected
- **Response:** Array of Room objects.

### `POST /api/rooms`
Creates a new room. Beds labeled "A", "B", etc. are generated automatically based on `totalBeds`.
- **Access:** Protected (Owner, Manager)
- **Request Body:**
  ```json
  {
    "roomNumber": 101,
    "roomName": "Deluxe Double",
    "totalBeds": 2,
    "description": "Premium double bed room"
  }
  ```

### `PUT /api/rooms/:id`
Updates details of a room.
- **Access:** Protected (Owner, Manager)

### `DELETE /api/rooms/:id`
Deletes a room and cascades deletion to all its beds.
- **Access:** Protected (Owner, Manager)

---

## 4. Students

### `GET /api/students`
Lists students with search, filters (active/past), and pagination.
- **Access:** Protected

### `POST /api/students`
Admits a new student. Assigns them to a bed and updates bed occupied status.
- **Access:** Protected (Owner, Manager)
- **Request Body:**
  ```json
  {
    "name": "Jane Doe",
    "admissionNumber": "ADM-001",
    "mobile": "9876543210",
    "roomId": 1,
    "bedId": 2,
    "joiningDate": "2026-07-01T00:00:00.000Z",
    "monthlyFee": 5000.0,
    "securityDeposit": 5000.0
  }
  ```

### `PUT /api/students/:id`
Updates student records.
- **Access:** Protected (Owner, Manager)

### `DELETE /api/students/:id`
Soft-deletes a student, checking them out of their bed and moving them to the "Past Students" archive.
- **Access:** Protected (Owner, Manager)

### `DELETE /api/students/:id/permanent`
Permanently deletes a student's history, associated fees, and documents.
- **Access:** Protected (Owner)

---

## 5. Fees & Payments

### `POST /api/fees/generate`
Generates monthly invoice records for all active students.
- **Access:** Protected (Owner, Manager, Accountant)
- **Request Body:**
  ```json
  {
    "month": "July",
    "year": 2026
  }
  ```

### `GET /api/payments`
Lists payment transactions filtered by `monthlyFeeId`.
- **Access:** Protected

### `POST /api/payments`
Records a payment transaction against a monthly invoice and generates a PDF receipt.
- **Access:** Protected (Owner, Manager, Accountant)
- **Request Body:**
  ```json
  {
    "monthlyFeeId": 12,
    "amount": 4500.00,
    "paymentMode": "UPI",
    "remarks": "Paid via GPay"
  }
  ```

### `GET /api/payments/:id/receipt`
Downloads the PDF receipt for a transaction.
- **Access:** Protected

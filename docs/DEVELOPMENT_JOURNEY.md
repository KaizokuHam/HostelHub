# HostelHub Development Journey

Welcome to the engineering retrospective of HostelHub. This document outlines the architectural decisions, database schemas, security designs, and debugging milestones that shaped Version 1.0.0.

---

## 🚪 Initial Development

### Project Motivation
HostelHub was conceived to replace manual ledgers and fragile spreadsheets with a cohesive, production-grade management application for student accommodation facilities. The core requirements were transaction safety, reliable seat/bed occupancy tracking, and a user experience simple enough for non-technical operators.

### Architecture Decisions & Tech Stack
To minimize installation footprint and eliminate native desktop binary issues, we chose a browser-served **Localhost Web Application** over an Electron wrapper:
- **Frontend**: React 18 with Vite for fast HMR and responsive layouts.
- **Backend**: Express.js server exposing a clean REST API.
- **Database**: MySQL 8 Server providing transactional consistency.
- **ORM**: Prisma ORM for type-safe query building and structured migrations.

---

## 💾 Database Design Challenges

### Schema Evolution: SQLite to MySQL
Initially, the project used SQLite. However, during billing runs (which update hundreds of rows concurrently), SQLite frequently threw `SQLITE_BUSY` write locks. Migrating to MySQL 8 solved this issue, providing row-level locking and enabling scheduled daily logical backups via `mysqldump`.

### Relationships & Data Integrity
HostelHub uses a strict relational model:
- A **Room** has a one-to-many relationship with **Beds**.
- A **Bed** has a one-to-one occupancy link with a **Student**.
- Enforced unique database indices prevent double-allocations at the SQL level.

### Historical Fee Snapshots
A naive billing system would dynamically look up a bed's price to calculate outstanding dues. However, if a hostel owner raises a room's rent in September, past invoices from June would retroactively change!
- **Solution**: We implemented snapshotting. The monthly invoicing runner freezes the rent price inside the created `MonthlyFee` record, making it immune to future bed rate modifications.

### Archiving Strategy vs. Hard Deletions
Deleting student records when they check out corrupts historical payment ledgers.
- **Solution**: We designed a soft-archiving state. Checked-out students are marked as inactive and unlinked from their bed, preserving their financial transaction history for accounting reports.

---

## ⚡ Backend Challenges

### Authentication & Router Security
We implemented stateless JSON Web Token (JWT) authorization. User roles (`Owner`, `Manager`, `Accountant`, `Receptionist`) are verified via backend authorization middlewares protecting critical CRUD endpoints.

### Setup Router & Concurrency Control
Initializing the database is a heavy operation.
- **Problem**: Concurrent setup clicks could trigger multiple migration threads, corrupting the schema.
- **Solution**: We added a global backend lock (`isInitializing`). Any concurrent `/initialize` requests are blocked and rejected immediately with a `429 (Too Many Requests)` status code.
- **Setup Stream**: To keep the client informed, setup progress is streamed chunk-by-chunk using chunked Transfer-Encoding, writing JSON progress lines directly to the response body.

---

## 🎨 Frontend Challenges

### Strict Setup Guarding
On application startup, a lock screen check is vital.
- **Problem**: If the database was not setup, the login screen would flash before the app realized configuration was missing.
- **Solution**: Refactored the boot sequence inside `AuthContext.jsx`. The client calls `/api/setup/status` first. If `setupRequired` is true, all React Router paths are overridden, locking the viewport to the `SetupWizard` page.

### HashRouter Navigation Splits
Because Vite uses React Router's `<HashRouter>`, standard redirection helpers like `window.location.href = '/login'` caused path splitting, resulting in URLs like `/setup#/login`.
- **Solution**: Implemented `redirectToRoute` utilizing `window.location.hash` updates directly, ensuring clean and correct hash transitions.

---

## ⚙️ Database Setup Challenges

### Legacy Batch Files vs. Integrated Setup Wizard
The legacy setup architecture used Windows `.bat` and PowerShell scripts (`Setup Database.bat`, `Start Hostel Management.bat`). This system regularly failed on user machines due to:
- Windows execution policies (`Set-ExecutionPolicy`).
- Missing or misconfigured system environment `PATH` variables.
- Host system MySQL CLI tool mismatches.

- **Solution**: We deleted all batch scripts and built an application-first **Setup Wizard** directly in the browser interface. The Express server validates connectivity, generates environment strings, spawns database tables, and registers the custom owner account in one flow.

### Windows Prisma DLL File-Locking Issue (`EPERM`)
A major hurdle during setup automation on Windows was the Prisma engine file lock:
- **The Problem**: Once React/Express loads `PrismaClient` to verify database health, the Node process imports and locks the query engine binary (`query_engine-windows.dll.node`). Any subsequent execution of `npx prisma migrate` or `npx prisma generate` returns an `EPERM` error, because Windows prevents overwriting locked engine binaries.
- **The Workaround**: We separated initialization logic. During the Setup phase, the backend checks database connectivity using raw `mysql2/promise` connections. Prisma is only loaded into memory *after* setup completes, ensuring migrations run without engine collisions.

---

## 🔐 Security Improvements

- **JWT Secret Self-Healing**: On first startup, if the setup wizard discovers that `JWT_SECRET` is missing from the environment file, the backend generates a cryptographically secure 64-character secret automatically.
- **Masked Password Security**: Setup status requests return database passwords masked as `●●●●●●●●` to prevent sensitive credentials from leaking in browser DevTools.
- **Zero Default Passwords**: Replaced hardcoded default credentials (`admin`/`admin123`) with a custom Owner creation step during setup.

---

## 🧪 QA & Testing Challenges
During verification, we identified several edge cases:
- Redirection loops on dashboard reloads.
- Missing error messages on bad port configuration.
- Concurrent initializations crashing MySQL.
We resolved these through structured QA passes, verifying that all system metrics display `0` on clean installs, confirming empty slates for Rooms and Students screens, and ensuring validation toasts handle all boundary conditions.

---

## 🧠 Lessons Learned

1. **Keep Deployment Application-First**: Eliminating script wrappers and moving setup to the application layer dramatically improves deployment success.
2. **Handle OS Locking Constraints Early**: Recognizing Windows file locking differences prevents binary compilation crashes later.
3. **Relational Constraints Save Code**: Relying on database keys and unique constraints prevents messy validation loops in JavaScript.
4. **Planning v2.0.0**: Future features will include full containerization via Docker-Compose, webhooks for SMS alerts, and Razorpay API checkouts.

---

HostelHub

Version 1.0.0

The first official release under KaizokuHam.

Every line of code tells the story of learning, failure, persistence, and growth.

---

Proudly built for KaizokuHam.

From now on...

KaizokuHam ain't stoppin'.

---

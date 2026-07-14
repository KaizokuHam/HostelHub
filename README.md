# 🏠 HostelHub

### Production-grade Hostel Management System
HostelHub is a modern, lightweight, full-stack hostel administration platform designed to simplify room allocation, student check-ins, fee collections, receipts processing, and administrative backups.

**🏴‍☠️ Built under the KaizokuHam namespace.**

---

## 📖 Project Overview

Running a hostel or student accommodation is often plagued by paper ledgers, fragmented spreadsheets, lost receipt files, and manual coordination errors. HostelHub solves these issues by providing a structured, localhost-first database dashboard that guarantees:
- **Single Source of Truth**: MySQL database constraints prevent double-booking beds or assigning multiple students to the same bed.
- **Automated Financial Snapshots**: Transaction-safe monthly fee invoice generation with simple payment reconciliation.
- **First-Class User Onboarding**: Dynamic Setup Wizard that configures environmental paths and connection strings in a browser, bypassing CLI setup entirely.

---

## 🛠️ Technology Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite | Single Page Application framework and build tooling |
| **Backend** | Express.js | Core REST API web server |
| **ORM** | Prisma | Typesafe database client and versioned migration engine |
| **Database** | MySQL 8 | Relational database storage |
| **Authentication** | JWT | Stateless authentication middleware with role-based routing |
| **Report Builders**| PDFKit + ExcelJS | On-the-fly PDF receipts and Excel dashboard reports |
| **Logging** | Winston | Server-side combined and error logging |

---

## ✨ Core Features

- **🏨 Room & Bed Allocations**: Interactive visual room status dashboard. Assign, transfer, or check out students with real-time bed availability updates.
- **👨‍🎓 Student Management**: Direct student admission workflow, including document uploads (photos/IDs) and student archiving records.
- **💳 Fee & Payment Module**: Bulk monthly invoice generation, outstanding dues logging, partial payment processing, and PDF print receipts.
- **📦 Maintenance & Backups**: Daily automated database backup cron job utilizing `mysqldump` and built-in system diagnostics reporting hardware/storage statistics.
- **🔒 Integrated Security**: Automatic secure JWT secret self-healing, bcrypt password hashing, and database password masking.

---

## 📂 Project Structure

```
.
├── backend/                  # Express.js REST API, uploads, backups, database schema & migrations
│   ├── prisma/               # Prisma schema files and db seed script
│   ├── src/                  # Express routes, controllers, and database middlewares
│   └── uploads/              # Photo and identity document repositories
├── frontend/                 # React SPA
│   ├── public/               # Public assets and index.html
│   └── src/                  # React views, custom components, and auth providers
├── docs/                     # Engineering retrospectives, guides, and technical walkthroughs
├── architecture/             # Merlin diagrams, schema charts, and request flows
└── screenshots/              # Application UI screenshot assets
```

---

## ⚡ Quick Start & Installation

### Prerequisites
- **Node.js** (v18.x or higher)
- **MySQL Server** (v8.0 or higher), running locally on port 3306.

### Step 1: Clone the Repository
```bash
git clone <repository-url>
cd hostel-management-system
```

### Step 2: Install Dependencies
Run the install command at the root to install all frontend and backend dependencies concurrently:
```bash
npm run install:all
```

### Step 3: Start Development Servers
Launch both the frontend (port 3000) and backend (port 5000) concurrently:
```bash
npm run dev
```

### Step 4: Run the Setup Wizard
Open your web browser and go to:
**http://localhost:3000**
- The system automatically detects missing environment files and redirects to the **Database Setup Wizard**.
- Enter your local MySQL credentials. Click **Test Connection** to verify database visibility.
- Enter your new **Owner Account Details** (Name, Username, Email, Password). These will be your admin login credentials.
- Click **Initialize Database**. The wizard will create the database, deploy migrations, generate the Prisma client, and seed settings.

### Step 5: Login
Upon success, the wizard automatically redirects to the Login screen. Sign in using your newly created Owner credentials to access the Dashboard.

---

## 🖼 Screenshots

| Dashboard | Students |
| :---: | :---: |
| ![Dashboard Screenshot](screenshots/dashboard.png) | ![Students Screenshot](screenshots/students.png) |

| Rooms | Fees |
| :---: | :---: |
| ![Rooms Screenshot](screenshots/rooms.png) | ![Fees Screenshot](screenshots/fees.png) |

| Setup Wizard | Login |
| :---: | :---: |
| *(Setup Wizard placeholder)* | ![Login Screenshot](screenshots/login.png) |

---

## 🚧 Future Enhancements
- **Containerization**: Full Docker-compose packaging for multi-environment deployments.
- **Notifications**: Automated WhatsApp and Email receipt dispatching integrations.
- **Multi-Tenant**: Support for multi-hostel networks under a consolidated administrator workspace.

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

# Localhost Deployment & Maintenance Guide

This document describes how to deploy, configure, backup, and maintain the Hostel Management System on a local machine.

---

## 1. System Requirements

- **Operating System:** Windows 10/11 (or Windows Server 2019+).
- **Runtime Environment:** Node.js (version 18.x or higher).
- **Database Engine:** MySQL Server (version 8.0 or higher), running locally on port 3306.
- **Port Availability:**
  - Port `3000` for the React/Vite development server.
  - Port `5000` for the Node/Express backend API.

---

## 2. Local Setup Workflow

The application is designed for an application-first configuration, automating environment setup and database initialization via a web-based Setup Wizard.

### Step 1: Install Dependencies
Run from the project root:
```bash
npm run install:all
```
This automatically installs dependencies for both the React frontend and the Express backend.

### Step 2: Start the Application
Run from the project root:
```bash
npm run dev
```
This starts both the backend API (port 5000) and the Vite frontend server (port 3000) concurrently.

### Step 3: Run the Setup Wizard
Open your browser and navigate to:
**http://localhost:3000**
On the first run, the system detects that database configuration is missing or incomplete, and automatically routes you to the integrated Setup Wizard.
1. Enter your MySQL host, port, username, password, and target database name.
2. Click **Test Connection** to verify database connectivity.
3. Click **Initialize Database** to automatically create the database (if missing), run database migrations, generate the Prisma Client, seed default settings, and create your custom system Owner administrator account.
4. Once completed, the wizard automatically redirects you to the Login Screen. Future startups will bypass setup and launch directly into the Login Screen.

---

## 3. Database Backups & Recovery

### Automated Backups
The backend includes a cron scheduler configured in [scheduler.js](file:///c:/Users/HP/OneDrive/Desktop/hostel/backend/src/utils/scheduler.js) that executes daily:
- **Command:** Uses `mysqldump` to create local SQL snapshots.
- **Location:** Saves backup files to `backend/uploads/backups/`.
- **Retention:** Automatically keeps only the last 10 backups, deleting older ones to preserve disk space.

### Manual Backups & Restore
1. Log in to the application.
2. Navigate to **Settings > Backups**.
3. Click **Create Backup** to trigger an immediate snapshot.
4. To restore, select a backup file from the list and click **Restore**. This will wipe existing tables and load the SQL file.

---

## 4. Diagnostics & Logs

- **Application Logs:** High-level logs are written by Winston to `backend/logs/` (e.g. `combined.log`, `error.log`).
- **Terminal Console Output:** Concurrent process logs are outputted directly in the active terminal window during development.
- **Diagnostics Page:** Go to **Diagnostics** inside the app sidebar to view:
  - System Uptime & memory usage.
  - Active database connection validation.
  - Folder sizes of uploads, photos, documents, and backups.
  - Total records count.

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

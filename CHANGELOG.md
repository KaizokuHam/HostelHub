# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-07-14

### Completed Features
- **Dashboard Metrics**: Interactive KPIs tracking student totals, bed allocations, room occupancy, current monthly fees, and revenue transaction statistics.
- **Room Management**: Grid layout room status view. Supports bed configurations, automated room visual mapping, and check-in/check-out bed states.
- **Admission Wizard**: Multi-step student check-in form to register student contact information, upload photos, allocate bed slots, and define billing start dates.
- **Financial Module**: Transaction-safe monthly invoice creation, custom payment billing, support for partial payments, and PDFKit-generated printable receipts.
- **Local Backup Cron**: Daily background backups running via `mysqldump` and storing sliding SQL files in a rolling 10-backup cycle.
- **System Diagnostics**: Admin overview showcasing CPU/memory health, active database connectivity status, and folder size storage usage.

### Architecture Improvements
- **Integrated Setup Wizard**: Replaced legacy, platform-dependent batch script installers (`Setup Database.bat`, etc.) with a clean, browser-driven setup wizard.
- **Windows Engine Lock Workaround**: Solved the Windows Prisma query engine DLL lock issue (`EPERM`) by running startup connection checks via raw `mysql2` connections, keeping Prisma unloaded until the database is fully configured.
- **Masked Password pre-population**: Integrated masked passwords (`●●●●●●●●`) on setup status checks to protect sensitive credentials from browser inspector leaks while allowing seamless updates.
- **Setup Concurrency Locking**: Configured setup initialization with a global concurrency lock (`isInitializing`) to prevent database corruption from concurrent setup requests.
- **JWT Secret Self-Healing**: Automated background generation of secure JWT secrets inside `.env` configurations if the secret variable is absent or deleted.
- **Strict Setup Guards**: Refactored `AuthContext` to lock application routing entirely to `/setup` if the backend reports setup is required, preventing login screens from flashing.

### Production Readiness
- **Custom Owner Creation**: Replaced hardcoded default administrative passwords (`admin`/`admin123`) with a custom Owner creation step during database setup.
- **No Dummy Data Seeding**: Cleaned the database seed scripts so that a fresh install contains zero rooms, beds, students, or payments. The first launch presents a completely clean slate.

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

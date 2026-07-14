# Project Timeline & Milestones

This log tracks the milestones and architectural phases of the Hostel Management System project from initial concept to public release.

---

## 📅 Chronological Development log

```mermaid
gantt
    title Hostel Management System Development Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1: Planning
    Conception & Requirements    :active, 2026-06-01, 2026-06-07
    Schema Modeling             :active, 2026-06-08, 2026-06-12
    section Phase 2: SQLite App
    Express API Development      : 2026-06-13, 2026-06-20
    React Frontend UI           : 2026-06-21, 2026-06-28
    Electron Wrapper Integration: 2026-06-29, 2026-07-02
    section Phase 3: Transition
    Debugging SQLite Locks      : 2026-07-03, 2026-07-05
    Migrating to MySQL & Localhost : 2026-07-06, 2026-07-10
    section Phase 4: Production
    Cleanup & Scripting          : 2026-07-11, 2026-07-12
    Open Source Polish & Release : 2026-07-13, 2026-07-13
```

---

## 🚀 Key Milestones

### 1. Requirements & Planning (2026-06-01 – 2026-06-12)
- **Milestone:** Finalized functional requirement specifications (managing ~100 beds, monthly collections, partial payments).
- **Architecture:** Initial database schema modeled for SQLite, focusing on room, bed, and student relations.

### 2. Core Development & Electron Integration (2026-06-13 – 2026-07-02)
- **Milestone:** Backend routes developed for student directory, room mapping, and fee invoices.
- **Milestone:** Built single-page React frontend with custom CSS themes (supporting dynamic light & dark mode).
- **Integration:** Integrated Electron wrapper and generated initial `.exe` installers.

### 3. SQLite Concurrency & Electron Debugging (2026-07-03 – 2026-07-05)
- **Milestone:** Identified database concurrency lockups (e.g. `SQLITE_BUSY` crashes) during background database backups.
- **Milestone:** Identified packaging failures on Windows machine pathways due to SQLite native compiler bindings conflicts.

### 4. Transition to MySQL & Localhost (2026-07-06 – 2026-07-10)
- **Milestone:** Abandoned Electron framework. Refactored application to run locally on a browser UI shell using Vite proxy rules.
- **Milestone:** Migrated Prisma engine provider from SQLite to MySQL Server, updating schema constraints and transaction handling.

### 5. Deployment Scripts & Code Cleanup (2026-07-11 – 2026-07-12)
- **Milestone:** Fixed static uploads directory serving mismatches in Express server.
- **Milestone:** Created automated startup scripts (`Setup Database.bat`, `Start Hostel Management.bat`, `Stop Hostel Management.bat`) to simplify local setups.
- **Cleanup:** Deleted obsolete Electron files, sqlite databases, and unused code.

### 6. Open Source Polish & Public Release (2026-07-13)
- **Milestone:** Redesigned README, created open-source files (`CONTRIBUTING.md`, `CHANGELOG.md`, `SECURITY.md`, `ROADMAP.md`), and published documentation.
- **Release:** Released version `1.0.0` ready for deployment and open-source collaboration.

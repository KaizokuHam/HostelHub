# Engineering Lessons Learned

This retrospective captures the architectural challenges, design iterations, and software engineering decisions encountered during the development of the Hostel Management System.

---

## 1. The Cost of Over-Engineering: Why Electron was Abandoned

Electron is a powerful framework for building cross-platform desktop applications using web technologies. However, for a local management utility, it introduced significant overhead:

- **Packaging & Dependency Fragility:** SQLite requires native C++ binary bindings compiled for the target platform. Minor updates to Node or Electron often resulted in compiler mismatch crashes, breaking automated CI/CD pipelines.
- **Resources Footprint:** Shipping a complete Chromium rendering window and a Node environment for a local dashboard inflated the installer size to 230+ MB, consuming excessive RAM (+150 MB idle).
- **Filesystem Restrictions:** Packaged installers placed files under administrative paths like `C:\Program Files`, triggering OS file system write locks on databases and upload repositories.

### Lesson Learned:
Choose the simplest deployment tool that meets customer requirements. Migrating to a browser-based localhost setup reduced the installer size by 99%, eliminated native bindings errors, and allowed standard browser tab sandboxing.

---

## 2. Choosing Stable Architecture over Feature Count

In the initial planning phase, there was a temptation to build features like third-party payment gateways, online sync nodes, and mobile messaging tools. 

- **The Trap:** Splitting dev focus into too many external API integrations led to regressions in basic features, such as broken checkout dates, mismatching bed allocations, or incorrect collection reports.
- **The Pivot:** We locked the feature set to core admin routines (Dashboard metrics, Room CRUD, Student check-in/out, Invoices, Backup logs, and PDF receipts) to ensure stability before adding integrations.

### Lesson Learned:
A small, bug-free codebase is infinitely more professional than a feature-rich, buggy application. Rigorous QA, relational schema constraints, and data audits are key to software quality.

---

## 3. Database Migration Discipline

Using ORMs like Prisma simplifies query writing but can lead to schema issues if migration tracking is neglected:

- **The Anti-Pattern:** Modifying databases manually using SQL shells (like adding columns or changing default values) throws Prisma migrations out of sync, causing subsequent `prisma db push` commands to wipe existing customer data.
- **The Correction:** We enforced migration discipline. Every database schema change must be applied strictly through the Prisma CLI (`npx prisma migrate dev --name <migration_name>`) and checked into version control.

### Lesson Learned:
Treat database schemas as code. Database changes must be tracked chronologically via versioned migrations to avoid data loss on local staging machines.

---

## 4. Customer-First Local Deployment

A common pitfall in developer portfolios is requiring users to manually run node commands (e.g. `npm install`, `node server.js`) across multiple windows. 

- **The Problem:** Non-technical operators (like hostel receptionists or wardens) will run into pathing errors, port collision crashes, or environment configuration mistakes.
- **The Solution:** We automated the startup processes using standard Windows batch files (`.bat`) and PowerShell commands. The setup script validates prerequisites, configures connection strings interactively, runs migrations, and starts the application, opening the web browser automatically.

### Lesson Learned:
Software engineering extends beyond code logic. Automating installation, error verification, and runtime processes is key to software maturity.

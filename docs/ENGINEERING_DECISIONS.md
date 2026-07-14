# Engineering Decisions Log

This document records the architectural choices, tradeoffs, evolution history, and problem-solving logs of the Hostel Management System.

---

## 1. Abandoning Electron Packaging

Originally, the application was built as a packaged desktop app using Electron. However, this introduced major release and support problems, leading to its abandonment in favor of a standard React/Vite + Express local server setup:

### Issues Encountered:
1. **SQLite Native Binary Compilation:** SQLite requires native C++ binary bindings compiled specifically for the target operating system and Electron Node version. Each time Node or Electron updated, developer build environments would break due to compiler version mismatch.
2. **Build Sizing:** The packaged application exceeded 200 MB for a simple dashboard because it bundle-packaged an entire Chromium runtime and Node runtime.
3. **Database File Locking:** Packaged applications written to standard Windows paths (like `Program Files`) would experience file system permission errors and lockups when attempting to read/write database files or store uploads.
4. **Auto-Updater Complexity:** Managing secure codesigning certificates (costing hundreds of dollars per year) was required to avoid Windows SmartScreen warnings on installer execution.

**Alternative Decision:** Transitioned to a localhost deployment model. The application runs locally using a browser as the UI shell. This preserves the security of standard desktop software while leveraging Vite's lightweight frontend server and an Express backend.

---

## 2. Transition from SQLite to MySQL

During early development, SQLite was used for simple file-based database operations. As the system reached production status, MySQL was selected as the database engine:

### Tradeoffs:
- **SQLite (Pros):** Zero-configuration, file-based, simple.
- **SQLite (Cons):** Concurrent write lockups. If the backend scheduled a backup using a file copy while an admin was generating fees, database write queries would crash with `SQLITE_BUSY`.
- **MySQL (Pros):** Full ACID compliance, concurrent client connections, robust transactional integrity, and native support for high-volume reads/writes.
- **MySQL (Cons):** Requires a running MySQL server on the target system.

**Decision:** We migrated the Prisma provider to `mysql` to support production workloads, audit trails, concurrent billing generation, and professional-grade backup procedures via standard `mysqldump`.

---

## 3. Resolving the `spawn node ENOENT` Error

During local sub-process execution (like running backups or triggering DB setups), the backend originally called command lines directly. On systems without Global environment PATH variables configured, this would raise a critical Node process error: `Error: spawn node ENOENT`.

### Resolution:
- Rewrote child process calls to explicitly resolve the current node executable pathway (`process.execPath`) rather than assuming `node` is present globally.
- Ensured batch script setups validate that `node` and `npm` are locally active and queryable before starting server executions.

---

## 4. Local Uploads Serving Path Bug

When Electron was abandoned, the working directory (`process.cwd()`) changed. Under Electron, the process ran with the root directory as the current working directory. With prefix-based development running (`npm run dev --prefix backend`), the working directory shifted to `backend/`.

### The Bug:
- Files uploaded via `multer` saved to `backend/uploads/` (since `process.cwd()` was `backend/`).
- However, the server served static assets from `../../uploads` (relative to `backend/src`), which pointed to the root `uploads/` directory.
- This resulted in broken images (404s) for student photos and document uploads.

### Resolution:
- Modified the static folder setup in [server.js](file:///c:/Users/HP/OneDrive/Desktop/hostel/backend/src/server.js) to dynamically map to the exact same base upload storage path:
  ```javascript
  const baseStoragePath = process.env.STORAGE_PATH || path.join(process.cwd(), 'uploads');
  app.use('/uploads', express.static(baseStoragePath));
  ```
- This resolves path inconsistencies under any directory startup layout.

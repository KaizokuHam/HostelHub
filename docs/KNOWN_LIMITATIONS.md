# Known Limitations & Constraints

This document lists the constraints, hardware limits, and operational trade-offs of the local deployment model of the Hostel Management System.

---

## 1. Single-Machine Network Limits

Since the application is deployed on `localhost` (127.0.0.1):
- **Local Access Only:** By default, Vite and Express listen on local interfaces. Other computers on the local area network (LAN) cannot access the dashboard.
- **LAN Access Workaround:** If LAN access is required, you must run the servers listening on all interfaces (`--host 0.0.0.0`) and open port 3000 in the Windows Defender Firewall.
- **No Native HTTPS:** Localhost runs on standard `http://`. Generating and printing receipts or uploading documents occurs in cleartext. In production internet environments, a reverse proxy (like Nginx) with SSL certificates is required.

---

## 2. Windows Service Management

- **Background Terminal Dependency:** The application is started via batch scripts running in standard Command Prompt (`cmd.exe`) shells. If the console window is closed, the backend and frontend services terminate immediately.
- **Service Alternative:** For permanent, non-interactive running (so the server starts on Windows boot without user login), you must wrap the processes as Windows Services using utilities like `NSSM` (Non-Sucking Service Manager).

---

## 3. Database Backup & Restore Permissions

- **MySQL CLI Dependencies:** Triggering backups and restores from the UI relies on system command execution of `mysqldump` and `mysql`.
- **System PATH Requirements:** For the backup and restore tools to function, the MySQL binary folder (e.g. `C:\Program Files\MySQL\MySQL Server 8.0\bin`) must be added to the Windows System Environment `PATH` variable. If not configured, the backup action will fail with a command execution error.

---

## 4. Concurrent Write Limits

- Although MySQL handles concurrency better than SQLite, the application does not implement distributed locks for critical operations (such as generating monthly fees or updating room inventory).
- If multiple administrators run bulk actions (like generating fees for the same month) simultaneously from different browser sessions on the LAN, database constraint violations (`@@unique([studentId, month, year])`) may occur.

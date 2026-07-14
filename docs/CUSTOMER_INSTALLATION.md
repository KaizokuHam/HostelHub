# Customer Installation Guide

Welcome! Follow this simple, step-by-step guide to install and run the Hostel Management System on your computer. 

No coding or terminal experience is required.

---

## Prerequisites (Install These First)

To run the application locally, your computer needs two support programs:

### 1. Install Node.js
Node.js allows the application server to run on your system.
1. Download the **LTS (Recommended for Most Users)** installer from: [Node.js Official Website](https://nodejs.org/).
2. Run the downloaded installer (e.g. `node-v18.x-x64.msi`).
3. Click **Next** through all steps, accept the terms, and click **Install**.
4. Once finished, restart your computer.

### 2. Install MySQL Database Server
MySQL is where your hostel records (student names, room allocations, payments) are securely stored.
1. Download the **MySQL Installer** from: [MySQL Downloads](https://dev.mysql.com/downloads/installer/).
2. Run the installer and choose the **Developer Default** or **Server Only** setup type.
3. During setup, you will be asked to set a **MySQL Root Password**. **Write this password down — you will need it during configuration.**
4. Complete the installation and make sure the MySQL service is started.

---

## Initial Installation & Launch

Once the prerequisites (Node.js and MySQL) are installed:

1. Open your project folder in terminal or command prompt.
2. Install all dependencies:
   ```bash
   npm run install:all
   ```
3. Start the application:
   ```bash
   npm run dev
   ```
4. Open your web browser and go to:
   **http://localhost:3000**

---

## Web Setup Wizard

When the application starts, it checks if a database connection exists. If not, the application opens the **Database Setup Wizard** page in your browser automatically.

1. **Enter Database Details**:
   - **MySQL Host**: `localhost` (default)
   - **MySQL Port**: `3306` (default)
   - **Database Name**: `hostel` (default database to create)
   - **MySQL Username**: `root` (default)
   - **MySQL Password**: Enter the password you set during the MySQL Server installation.

2. **Verify Connectivity**:
   - Click the **Test Connection** button.
   - The UI will display a clean status message (e.g., `✅ Connection Successful` or `❌ Authentication Failed`).

3. **Initialize Database**:
   - Click the **Initialize Database** button.
   - The interface will display a real-time progress list showing:
     - `✓ Connecting & Creating Database`
     - `✓ Generating Prisma Client`
     - `✓ Applying Database Schema`
     - `✓ Seeding Database Default Records`
     - `✓ Finalizing Setup`
   - If any step fails, an inline error message and detailed troubleshooting logs will appear. Adjust your credentials and try again.

---

## Accessing the Application

Once setup completes successfully, the Wizard will automatically redirect you to the **Login Screen**.

### Owner Credentials:
During the database Setup Wizard configuration, you will be prompted to create your primary Owner administrator account. Type in your custom Username, Email, and Password. Use those exact custom credentials to log in. No default password is provided, ensuring high security from first boot.

---

## Troubleshooting Common Errors

### 1. "Could not connect to MySQL"
- **Cause:** The MySQL Server service is stopped or did not start automatically.
- **Fix:** Open the Windows **Services** application (search "Services" in the start menu), find **MySQL80** (or similar), right-click it, and click **Start** or **Restart**. Then click **Test Connection** again.

### 2. "Authentication Failed"
- **Cause:** The password provided for your MySQL username was incorrect.
- **Fix:** Double-check your MySQL root password, correct it in the form, and try again.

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


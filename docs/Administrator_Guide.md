# Hostel Management System - Administrator Guide

## Overview
The Hostel Management System is a modern, reliable localhost web application designed for hostel owners and managers to efficiently track students, room occupancies, fees, and payments.

## Initial Setup
1. When you first launch the application, you will be guided through the **Setup Wizard** in your web browser.
2. **Database Initialization**: The system connects to a local MySQL instance. Provide your MySQL database connection credentials via the Setup Wizard web form. The system will automatically create the database and run all migrations.
3. **Owner Account**: Create your primary Owner account. This account cannot be deleted and has access to all settings and financial records.

## Daily Operations
### Managing Rooms & Beds
- Navigate to the **Rooms** section.
- You can create rooms in bulk or individually.
- Each room contains automatically generated beds (e.g., Room 101 has beds 101-A, 101-B).
- Beds are automatically marked as "Occupied" when a student is admitted and assigned to that bed.

### Admitting Students
- Navigate to the **Students** section and click "Add Student" to trigger the **Admission Wizard**.
- Required information includes Name, Mobile, and Room/Bed assignment.
- Upon admission, the student's status becomes "Active". 

### Financial Management
- **Monthly Fees Generation**: At the start of every month, go to **Fees** and click "Generate Fees for All Students". This takes a snapshot of the current bed prices and assigns a fee record to every active student.
- **Recording Payments**: Go to the student's profile or the **Payments** tab to record a payment against a generated fee. Partial payments are supported.
- **Receipts**: Upon recording a payment, a digital receipt is automatically generated and can be printed or saved as a PDF.

## Maintenance & Backups
- **Diagnostics**: The Diagnostics page gives you a quick overview of system health, database connectivity, and local storage usage (photos and documents).
- **Backups**: The system automatically generates daily database backups using `mysqldump` and stores them in the `backups/` folder. You can also trigger manual backups from the **Settings > Backups** page.
- **Restore**: If you need to restore a backup, you can do so directly from the interface by selecting an available `.sql` backup file.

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

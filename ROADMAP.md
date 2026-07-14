# Future Roadmap

This roadmap outlines planned features, structural refactoring, and integration stages for the Hostel Management System.

---

## 📅 Version 1.1 - Short-Term Refinement (Stability & Control)

*Focus: Direct UI integrations, diagnostic checks, and administrator usability.*

- [ ] **Direct Backup Download:** Allow administrators to download database SQL backups directly from the browser UI rather than manually fetching them from the filesystem.
- [ ] **Email Notification Dispatch:** Integrate automated transaction SMTP notifications (receipt PDFs dispatched to student email addresses upon recording payments).
- [ ] **System Health Warnings:** Alert users in the sidebar if the local MySQL database server approaches capacity or if CPU utilization spikes during invoicing runs.
- [ ] **Pagination Customization:** Allow users to choose page listing size limits (10, 25, 50, 100 entries per page).

---

## 📅 Version 1.5 - Medium-Term Expansion (Integrations & Deployment)

*Focus: Online billing automation, containerized setups, and multi-user scaling.*

- [ ] **Online Payments Gateway:** Integrate Razorpay, Stripe, or local UPI API gateways to support direct online student payment processing.
- [ ] **Direct UPI QR Code Generation:** Generate print-ready QR codes dynamically on PDF receipts, linking directly to UPI transfer addresses.
- [ ] **Docker Containerization:** Package the client, server, and MySQL database into structured Docker containers using `docker-compose` for cross-platform running.
- [ ] **Automatic App Updates:** A lightweight, optional script updater checking GitHub tags for schema and application updates.

---

## 📅 Version 2.0 - Long-Term Horizon (Enterprise & Mobile)

*Focus: Multi-tenancy, cross-hostel tracking, and mobile native apps.*

- [ ] **Multi-Hostel Tenant Mode:** Allow owner accounts to manage multiple distinct hostels, shared bed inventories, and separate accountant permissions from a single dashboard.
- [ ] **Mobile Companion Application:** Build a React Native mobile application for receptionists and wardens to perform check-ins, record cash collections, and upload student photo IDs directly from their phones.
- [ ] **Cloud Migration Tier:** Cloud database adapter options (Supabase, AWS RDS) supporting centralized hosting.
- [ ] **Biometric API Integration:** Sync physical hostel biometric gates with the checkout and admissions endpoints to automate room attendance audits.

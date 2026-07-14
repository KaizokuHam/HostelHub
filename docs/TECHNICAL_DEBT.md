# Technical Debt & Engineering Compromises

This document captures the design tradeoffs, current architectural compromises, and recommended refactoring trajectories for the Hostel Management System.

---

## 1. Current Architectural Compromises

### A. Local Filesystem Asset Storage Mismatch
- **Compromise:** The application stores student photos and documents directly on the local filesystem (`backend/uploads/`).
- **Consequence:** This binds the backend API server to a single local machine volume. The system cannot be deployed behind a load balancer or across multiple cloud containers (e.g. AWS ECS) without losing access to uploaded files.
- **Remedy:** Refactor the storage layer to use an abstract interface (e.g. AWS S3, Cloudinary, or Supabase Storage) via a standard storage controller.

### B. Client-Side Hardcoded Port References
- **Compromise:** The frontend React code references `http://localhost:5000/uploads/` directly in component pathways (like [DocumentUpload.jsx](file:///c:/Users/HP/OneDrive/Desktop/hostel/frontend/src/components/DocumentUpload.jsx)).
- **Consequence:** If the backend port changes (e.g. if port 5000 is occupied and defaults to another port), static resource loading will break despite proxy configurations.
- **Remedy:** Move the base upload asset URL into an environment variable (`import.meta.env.VITE_ASSETS_BASE_URL`) or resolve paths relative to the current host location if proxied.

### C. JWT Storage in LocalStorage
- **Compromise:** JSON Web Tokens (JWT) are stored in the browser's `localStorage` to manage session persistence.
- **Consequence:** Storing tokens in `localStorage` makes the session vulnerable to Cross-Site Scripting (XSS) attacks. If a malicious script runs, it can read the admin token.
- **Remedy:** Transition session management to secure, `HttpOnly` and `SameSite=Strict` cookies, preventing Javascript from reading the token directly.

---

## 2. Recommended Refactoring Stages

### A. In-Memory State Caching
- **Compromise:** The frontend makes database requests on every navigation path update.
- **Refactor:** Integrate library wrappers like **React Query** or **SWR** to manage cache invalidations, auto-refresh student directory results, and optimize data fetches.

### B. Background Task Management
- **Compromise:** Invoicing and backup tasks are executed synchronously inside Express request cycles or in simple local `node-cron` schedules.
- **Refactor:** If database capacity increases, offload long-running cron tasks to background job queues (like Redis with BullMQ) to keep Express API threads fully responsive.

### C. Docker Containerization
- **Compromise:** Setting up the database and node servers requires running batch scripts directly on a local Windows host machine.
- **Refactor:** Create a root `Dockerfile` and a `docker-compose.yml` stack to orchestrate the Node server, React client, and a MySQL container with zero local host installations required.

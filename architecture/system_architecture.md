# System Architecture Guide

The Hostel Management System is designed as a decoupled client-server web application deployed locally on a host machine. It features a React-based Single Page Application (SPA) frontend and a Node.js Express backend using Prisma ORM to interact with a MySQL database.

## System Architecture Diagram

```mermaid
graph TD
    subgraph Client ["Client Tier (localhost:3000)"]
        SPA["React (Vite) SPA"]
        Router["React Router v6 (HashRouter)"]
        Context["Auth Context (JWT Storage)"]
        CSS["Vanilla CSS (Variables Theme System)"]
        SPA --> Router
        SPA --> Context
        SPA --> CSS
    end

    subgraph Server ["Application Tier (localhost:5000)"]
        Express["Express Server"]
        AuthMid["JWT Auth Middleware"]
        UploadMid["Multer Upload Middleware"]
        Routes["API Router Paths"]
        Prisma["Prisma ORM Client"]
        Logger["Winston logger"]
        
        Express --> AuthMid
        Express --> UploadMid
        Express --> Routes
        Routes --> Prisma
        Express --> Logger
    end

    subgraph Database ["Data Tier (localhost:3306)"]
        MySQL[(MySQL Server)]
        Prisma --> MySQL
    end

    subgraph FileSystem ["Storage Tier"]
        UploadsDir["backend/uploads/"]
        PhotosDir["backend/uploads/photos/"]
        DocsDir["backend/uploads/documents/"]
        BackupsDir["backend/uploads/backups/"]
        
        UploadMid --> UploadsDir
        UploadsDir --> PhotosDir
        UploadsDir --> DocsDir
        Express --> BackupsDir
    end

    %% Communication Links
    SPA -- "HTTP Requests (/api/*)" --> Express
    ViteProxy["Vite Proxy Config"] -. "Maps localhost:3000/api to 5000/api" .- SPA
```

## Component Breakdown

### 1. Frontend Client
- **Framework:** React 18 + Vite.
- **Routing:** React Router v6 using hash-based routing (`#/`), allowing clean subpath updates without triggering server-side page loads.
- **State Management:** React Hooks (`useState`, `useEffect`, `useContext`) manage login state, search, and dynamic lists.
- **Styling:** Vanilla CSS with custom property color schemes (light and dark modes) defined at the `:root` pseudo-class level in [index.css](file:///c:/Users/HP/OneDrive/Desktop/hostel/frontend/src/index.css).

### 2. Backend Server
- **Framework:** Node.js with Express framework.
- **Authentication:** Stateless token authentication using JSON Web Tokens (JWT). Client requests include the token in the `Authorization: Bearer <token>` header, which the authentication middleware decrypts and assigns to `req.admin`.
- **Static Assets:** Serves student photographs, uploaded documents, and receipts stored locally.

### 3. Database Layer
- **ORM:** Prisma Client.
- **Database Engine:** MySQL Server (version 8.x). The schema defines tables for admin users, rooms, beds, students, monthly fees, locks, receipts, audit logs, and calendar events.

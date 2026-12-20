# CampusFind – Smart Campus Lost & Found Management System

**Role-based MERN application for reporting lost or found campus belongings, browsing with server-side search and pagination, submitting private ownership claims, and verifying returns through an admin workspace.**

![React](https://img.shields.io/badge/React-19-61DAFB)
![React Router](https://img.shields.io/badge/React%20Router-8-CA4245)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![Express](https://img.shields.io/badge/Express-4.21-000000)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248)
![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20RBAC-1f6247)

---

## 1. Overview

**CampusFind** is a full-stack campus lost-and-found management system built with the MERN stack.

- **What problem it solves:** Replaces scattered chat messages and physical notice boards with one centralized portal where belongings can be reported, searched, claimed privately, and verified before handover.
- **Who uses it:** Two authenticated roles plus public browsing:
  - **Guest:** Browse, search, filter, and inspect public item reports (no personal contact emails exposed).
  - **Student:** Manage own lost/found reports, submit private ownership claims on open found items, track decisions, and view pickup instructions once approved.
  - **Admin:** Post items turned in at the campus desk, manage all reports, review private claim proofs, approve/reject claims with pickup details, and monitor live statistics.
- **Engineering focus:** Clean MVC backend, backend-enforced RBAC and ownership checks, atomic claim-approval rollback, unique compound DB index preventing duplicate claims, lightweight custom CSS design system (zero heavy UI/icon libraries), and easy-to-follow React component reuse.

---

## 2. Key Features

- **Authentication & Session Resilience:** Student registration (full name, email, password with `bcryptjs` hashing), JWT login, automatic session restoration via `GET /api/auth/me` on browser refresh, no redundant `/me` call right after login/register, automatic sign-out on expired `401` tokens, and graceful handling of temporary network errors.
- **Public Campus Board (`/`, `/items`):** Live MongoDB summary counts on the welcome page, keyword search (ReDoS-safe escaped regex), type tabs (`All`, `Lost`, `Found`), category & status dropdown filters, URL query-parameter sync (`useSearchParams`), Reset filters, server-side pagination, and clear **`Claim this item →`** buttons on open found items.
- **Item Details & Guided Flows (`/items/:id`):** Contextual panels for owners, admins, guests, lost items, resolved items, and already-claimed items (`myClaim`). Clicking **`I found this — report it`** on a lost item pre-fills the report form (`type=found`, `title`, `category`).
- **Student Dashboard (`/dashboard`):** Quick action cards (including direct shortcut to claimable found items), live personal counts, recent personal reports & claims, and latest campus board items loaded in parallel via `Promise.all`.
- **Report Management (`/report`, `/my-items`):** Shared `ItemFormFields` component, client- and server-side validation details, type/status filtering, Edit modal, and Delete confirmation modal (automatically removes linked claims on delete).
- **Private Claims & Pickup Details (`/my-claims`):** Only the claimant and admins can read proof messages. Claims enforce 1 claim per student per item at both UI and database levels. Once approved, students see a **Pickup details** card containing the admin's instructions (`adminNote`), reviewing admin's name, clickable email, and approval date.
- **Admin Workspace (`/admin`):** Tabbed workspace (`Overview`, `Items`, `Claims`) synced via `?tab=`:
  - **Overview:** Live statistics for items (lost/found, open/resolved) and claims (pending/approved/rejected), pending claims quick queue, and recent reports.
  - **Manage Items:** Search/filter table with Resolve/Reopen toggle, Edit modal, and Delete confirmation modal.
  - **Review Claims:** Search/filter table, Claim Detail modal with full private proof, and Approve/Reject modal supporting optional pickup instructions or rejection reasons.

---

## 3. Technology Stack

### Frontend
- **React 19** & **JavaScript (ES Modules)**
- **React Router 8** (`BrowserRouter`, nested layouts, `<Outlet />`, `useParams`, `useSearchParams`)
- **Vite 8**
- **Fetch API** (centralized `lib/api.js` wrapper with Bearer token attachment and global `401` handler)
- **Context API** (`AuthContext`) & built-in React hooks
- **Custom CSS** (single centralized design system using `:root` custom properties, responsive breakpoints, zero heavy UI or icon frameworks)

### Backend
- **Node.js** (ES Modules)
- **Express 4.21**
- **MongoDB** & **Mongoose 8.7**
- **JWT** (`jsonwebtoken`) & **`bcryptjs`**
- **`cors`** & **`dotenv`**

---

## 4. Screenshots

- **Welcome Page:**  
  <img width="1901" height="907" alt="image" src="https://github.com/user-attachments/assets/cae7bfb3-047b-4d61-b1a5-44f74adbfc89" />
- **Browse, Search & Filter (`/items`):**  
  <img width="1897" height="915" alt="image" src="https://github.com/user-attachments/assets/1a85a541-5ced-4617-8dd4-9187ec72749a" />

- **Student Dashboard (`/dashboard`):**  
  <img width="1902" height="916" alt="image" src="https://github.com/user-attachments/assets/ab4051cc-12d4-4842-b6dc-9b7268f7392c" />

- **Report Item Form (`/report`):**  
  <img width="1897" height="912" alt="image" src="https://github.com/user-attachments/assets/eb0466db-220a-435f-b4c5-0ccc3ab05546" />
- **My Claims with Pickup Details (`/my-claims`):**  
  <img width="1897" height="906" alt="image" src="https://github.com/user-attachments/assets/2ecfb607-fe9c-4070-909f-6e3a96bbbbc7" />

- **Admin Workspace — Overview & Claims (`/admin`):**  
  <img width="1917" height="907" alt="image" src="https://github.com/user-attachments/assets/518afb0a-e3bd-46d6-92a4-3aed5195af33" />

---

## 5. Architecture

### High-Level System Architecture

```mermaid
flowchart LR
    Browser["React SPA (Vite / Port 5173)"] -->|"HTTPS / JSON + Bearer JWT"| API["Express API (/api, Port 5000)"]
    API --> MW["CORS / JSON Parser / Rate Limit"]
    MW --> Routes["Routes + Auth / OptionalAuth + RBAC + ObjectId Check"]
    Routes --> Controllers["Controllers (Business Rules)"]
    Controllers --> Models["Mongoose 8 Models"]
    Models --> Mongo["MongoDB (users, items, claims)"]
```

### Backend Request Lifecycle

```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> Parse["cors + express.json()"]
    Parse --> RL["loginRateLimit (/api/auth/login)"]
    RL --> Auth["auth / optionalAuth (JWT + live User lookup)"]
    Auth --> RBAC["requireAdmin (role === 'admin')"]
    RBAC --> Val["validateObjectId (:id params)"]
    Val --> Ctrl["Controller (Ownership & Workflow Guards)"]
    Ctrl --> Resp["JSON Response / Centralized errorHandler"]
```

### Authentication & Session Flow

```mermaid
sequenceDiagram
    participant UI as React App (AuthContext + api.js)
    participant API as Express /api
    participant DB as MongoDB

    UI->>API: POST /api/auth/login (email, password)
    API->>DB: Verify email & bcrypt password hash
    DB-->>API: User document
    API-->>UI: 200 OK { token, user }
    UI->>UI: Save JWT in localStorage & update AuthContext

    Note over UI,API: On browser refresh
    UI->>API: GET /api/auth/me (Authorization: Bearer JWT)
    API->>DB: Verify JWT & fetch live user role
    alt Valid token
        API-->>UI: 200 OK { user }
    else 401 Invalid / expired token
        API-->>UI: 401 Unauthorized
        UI->>UI: Clear token & redirect to /login
    end
```

### Frontend Architecture

- `src/pages/` — One focused file per route (`WelcomePage`, `AuthPages`, `BrowseItemsPage`, `ItemDetailPage`, `StudentDashboardPage`, `ReportItemPage`, `MyItemsPage`, `MyClaimsPage`, `AdminDashboard`, `NotFoundPage`)
- `src/components/` — Reusable UI (`UI.jsx`, `Icons.jsx`), layouts (`Navbar`, `Footer`, `WorkspaceLayout`), and auth guard (`ProtectedRoute`)
- `src/context/` — `AuthContext` managing session restoration, login, register, logout, and global `401` reset
- `src/lib/` — `api.js` (Fetch wrapper) and `constants.js` (shared categories, formatters, error helper)
- `src/styles.css` — Centralized responsive design system with CSS custom properties

---

## 6. Role & Permission Matrix

| Capability | Guest | Student | Admin |
|---|:---:|:---:|:---:|
| View welcome page & browse/search/filter public items | Yes | Yes | Yes |
| View public item details (reporter email hidden) | Yes | Yes | Yes |
| Register student account / Sign in | Yes | — | — |
| Access Student Dashboard (`/dashboard`) | No | Yes | Yes |
| Report a lost or found item (`/report`) | No | Yes | Yes |
| Edit / Delete own reports (`/my-items`) | No | Yes | Yes |
| Submit a private claim on an open **found** item | No | Yes (not own) | No (UI hidden) |
| View own claims, proof messages & pickup details (`/my-claims`) | No | Yes | Yes |
| Access Admin Workspace (`/admin`) | No | No (`403`) | Yes |
| View all claims + claimant name/email/proof | No | No | Yes |
| Approve or Reject pending claims + add pickup note | No | No | Yes |
| Resolve / Reopen / Edit / Delete **any** item | No | No | Yes |

> Public registration (`/api/auth/register`) always enforces `role: "student"`. Admin accounts are created via `backend/seed.js` or promoted directly in MongoDB.

---

## 7. Item & Claim Workflows

### Item Lifecycle

```mermaid
stateDiagram-v2
    Open --> Resolved: "Claim approved (auto) / Admin manual update"
    Resolved --> Open: "Admin reopens item"
```

### Claim Lifecycle (`PATCH /api/claims/:id/status`)

```mermaid
stateDiagram-v2
    Pending --> Approved: "Admin approves (optional pickup note)"
    Pending --> Rejected: "Admin rejects / Auto-rejected when competing claim wins"
```

When an admin **approves** a claim, the backend atomically:
1. Changes the claim from `pending` → `approved` (saving `adminNote`, `reviewedBy`, and `reviewedAt`).
2. Changes the linked item from `open` → `resolved` (updating `updatedAt`).
3. Automatically sets any other `pending` claims on that same item to `rejected` with the note *"Another claim for this item was approved."*
4. Rolls the claim back to `pending` (`409 Conflict`) if the item is no longer `open`.

---

## 8. Database Design

```mermaid
erDiagram
    User ||--o{ Item : "owns / posts"
    User ||--o{ Claim : "submits (claimer)"
    User ||--o{ Claim : "reviews (reviewedBy)"
    Item ||--o{ Claim : "receives"
```

CampusFind uses 3 MongoDB collections:
- **`users`** — `name`, `email` (unique, lowercase), `password` (bcrypt hashed), `role` (`student` | `admin`), `createdAt`.
- **`items`** — `type` (`lost` | `found`), `category`, `title`, `description`, `location`, `owner` (ref `User`), `isPublic`, `status` (`open` | `resolved`), `createdAt`, `updatedAt`.
- **`claims`** — `item` (ref `Item`), `claimer` (ref `User`), `message`, `status` (`pending` | `approved` | `rejected`), `adminNote`, `reviewedBy` (ref `User`), `reviewedAt`, `createdAt`. Unique compound index on **`{ item: 1, claimer: 1 }`**.

Deleting an item cascades `Claim.deleteMany({ item })` to prevent orphaned claims.

---

## 9. API Documentation

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check (`{ status: "ok" }`) |
| `POST` | `/api/auth/register` | Public | Register a new student (`name`, `email`, `password`) → `201` |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate user & issue JWT → `200` |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated user |
| `GET` | `/api/items` | Public | List public items; supports optional `type`, `category`, `status`, `q`, `page`, `limit` |
| `GET` | `/api/items/mine` | Auth | List items posted by the current user |
| `GET` | `/api/items/:id` | Optional Auth | Item details + `myClaim` if signed in |
| `POST` | `/api/items` | Auth | Create a lost or found item report → `201` |
| `PATCH` | `/api/items/:id` | Owner / Admin | Update whitelisted fields (`type`, `category`, `title`, `description`, `location`) |
| `DELETE` | `/api/items/:id` | Owner / Admin | Delete item and linked claims → `204` |
| `PATCH` | `/api/items/:id/status` | Admin | Toggle item `open` / `resolved` |
| `POST` | `/api/claims` | Auth | Submit private claim on an open found item → `201` |
| `GET` | `/api/claims/mine` | Auth | List own claims (`reviewedBy` contact returned **only** when `approved`) |
| `GET` | `/api/claims` | Admin | List all claims with populated `item`, `claimer`, and `reviewedBy` |
| `PATCH` | `/api/claims/:id/status` | Admin | Approve or reject pending claim with optional `adminNote` |

---

## 10. Installation & Setup

### Prerequisites
- **Node.js 20.19+** (`22.12+` recommended)
- **npm**
- **MongoDB** (local at `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### Setup Steps (PowerShell)

```powershell
# 1. Clone the repository
git clone https://github.com/Sanika-deshkar/CampusFind.git
cd CampusFind

# 2. Install backend and frontend dependencies
cd backend
npm install
cd ../frontend
npm install

# 3. Configure environment files (never commit real .env files)
cd ..
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
# Edit backend/.env with your MONGO_URI, JWT_SECRET, and seed credentials

# 4. Seed Admin & Student accounts + sample items (from backend/)
cd backend
npm run seed

# 5. Start the backend API (http://127.0.0.1:5000)
npm run dev

# 6. In a second terminal, start the frontend app (http://localhost:5173)
cd frontend
npm run dev
```

*(Note: To promote an existing registered account to admin directly, update its `role` field to `"admin"` in MongoDB Atlas or `mongosh`.)*

---

## 11. Environment Variables

### Backend (`backend/.env.example`)

| Variable | Purpose |
|---|---|
| `PORT` | HTTP server port (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key used to sign/verify JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (default `30d`) |
| `BCRYPT_SALT_ROUNDS` | Bcrypt cost factor (default `10`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_NAME` / `SEED_ADMIN_PASSWORD` | Seeded admin account details |
| `SEED_STUDENT_EMAIL` / `SEED_STUDENT_NAME` / `SEED_STUDENT_PASSWORD` | Seeded student account details |
| `API_BASE_URL` | Base URL used by `npm run smoke` (default `http://127.0.0.1:5000`) |

### Frontend (`frontend/.env.example`)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL (default `http://127.0.0.1:5000/api`) |

---

## 12. Verification & Checks

```powershell
# Non-destructive API smoke test (with MongoDB & backend running)
cd backend
npm run smoke

# Frontend production build
cd frontend
npm run build
```

- **Backend syntax:** Verified all `.js` files under `backend/` with `node --check`.
- **Frontend build:** Verified clean Vite production build (`112 modules`, `~25 kB` CSS / `~337 kB` JS uncompressed; `~5.1 kB` / `~99 kB` gzipped).
- **End-to-end API integration checks:** Verified health, registration/privilege-escalation block/validation, login/auth persistence, item CRUD/ownership/mass-assignment protection, `type`/`category`/`status`/regex-safe `q`/pagination filters, claim privacy/uniqueness/`myClaim`, atomic approval with pickup details (`adminNote`, `reviewedBy` scoped strictly to approved claims), auto-rejection of competing claims, cascade deletion of linked claims, invalid ObjectId `400`, and `404` handling.

---

## 13. Security Highlights

- Passwords hashed with **`bcryptjs`** via Mongoose `pre("save")` hook; never returned in API responses.
- Public signup hardcodes `role: "student"` to prevent privilege escalation.
- `auth` middleware verifies the JWT **and** queries MongoDB for the user's live `role` so deleted accounts or role changes take effect immediately.
- Two-layer authorization: `requireAdmin` middleware + ownership checks (`isOwnerOrAdmin`).
- Mass-assignment protection: `updateItem` whitelists `editableFields` (`type`, `category`, `title`, `description`, `location`).
- Claim proof messages are private to the claimant and admins; admin contact info (`reviewedBy`) is revealed to a student **only** when their claim is `approved`.
- Unique compound index `{ item: 1, claimer: 1 }` prevents duplicate claims at the database level.
- `escapeRegex()` sanitizes search input against regex injection / ReDoS.
- In-memory IP rate limiter on `POST /api/auth/login` (`10` attempts / `15` min, `Retry-After` + `429`).
- `validateObjectId` rejects malformed Mongo IDs early with HTTP `400`.

---

## 14. Engineering Decisions

- **Streamlined MVP Scope:** Kept the codebase intentionally clean, modular, and dependency-light so it runs smoothly on low-RAM machines and remains straightforward to maintain.
- **Admin Posts Found Desk Items:** Real campus lost-and-found offices receive items physically, so both students and admins can post `Found` items while only students submit claims and admins verify them.
- **Atomic Conditional Updates + Rollback:** Prevents double-approval race conditions on standalone MongoDB instances without requiring replica-set-only setup.
- **URL-Synced Filters (`useSearchParams`):** Keeps search, filters, pagination, and active admin tabs intact across browser refreshes and shareable links.
- **Reusable Shared Components:** `ItemFormFields`, `ItemCard`, `Modal`, `ConfirmModal`, `StatusBadge`, `Alert`, and `Pagination` eliminate duplication across Student and Admin flows.

---

## 15. Limitations & Future Improvements

**Current Limitations:**
- Rate limiter is in-memory (resets on restart; use Redis for multi-instance production).
- JWTs are stored in `localStorage` for SPA simplicity (`HttpOnly`, `SameSite`, `Secure` cookies would reduce XSS exposure).
- Atomic claim approval uses conditional updates + rollback (a multi-document MongoDB transaction is ideal on replica-set deployments).
- Separate `Lost` and `Found` reports are not yet auto-linked in the database (only the claimed `Found` item auto-resolves on approval).
- Screenshots are placeholders awaiting local captures.

**Potential Future Improvements:**
- Optional item photo uploads (Cloudinary / S3).
- Email notifications when claims are approved (with pickup details) or rejected.
- Linking matching `Lost` reports when a `Found` item is resolved.
- Server-side pagination inside admin tables and automated Jest/Supertest + React Testing Library suites.

---

## 16. Repository Structure

```text
CampusFind/
├── backend/
│   ├── config/db.js                # MongoDB connection
│   ├── controllers/                # authController, itemController, claimController
│   ├── middleware/                 # auth (JWT + RBAC), errorHandler, loginRateLimit, validation
│   ├── models/                     # User, Item, Claim schemas
│   ├── routes/                     # authRoutes, itemRoutes, claimRoutes
│   ├── scripts/apiSmokeTest.js     # Non-destructive API smoke test
│   ├── utils/AppError.js           # Operational error class
│   ├── .env.example
│   ├── package.json
│   ├── seed.js                     # Idempotent seed script
│   └── server.js                   # Express entry point
├── frontend/
│   ├── src/
│   │   ├── components/             # Icons, UI, Navbar, Footer, WorkspaceLayout, ProtectedRoute
│   │   ├── context/AuthContext.jsx # Global JWT session state
│   │   ├── lib/                    # api.js (fetch wrapper), constants.js
│   │   ├── pages/                  # Welcome, Auth, BrowseItems, ItemDetail, StudentDashboard,
│   │   │                           # ReportItem, MyItems, MyClaims, AdminDashboard, NotFound
│   │   ├── App.jsx                 # Route table & public/workspace layouts
│   │   ├── main.jsx                # React entry point
│   │   └── styles.css              # Centralized responsive design system
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## 17. License

This project is open-source for educational and portfolio purposes. Add a `LICENSE` file if you wish to specify redistribution terms.

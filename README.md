# CampusFind

CampusFind is a full-stack **Smart Campus Lost and Found Management System** built with the MERN stack (**MongoDB, Express.js, React 19, Node.js**) and JWT authentication.

Students can create accounts, report lost or found belongings, search and filter the campus board, submit private ownership claims for open found items, and track claim decisions. Admins manage reported items, review private proof messages, and approve or reject claims from a dedicated workspace.

## Key Features

### Student Portal
- **Authentication:** Register (with full name, email, and password), sign in, persistent session restoration, and automatic logout on expired tokens.
- **Student Dashboard (`/dashboard`):** Quick actions, live personal summary stats, recent personal reports/claims, and latest campus board items.
- **Browse & Search (`/items`):** Keyword search, type tabs (All / Lost / Found), category and status filters, URL-synced filters (survives refresh), reset filters, and server-side pagination.
- **Item Details (`/items/:id`):** Contextual status notices, owner/admin controls, private ownership claim form with duplicate-claim prevention and character counter.
- **Report Item (`/report`):** Clean lost/found form with client- and server-side validation.
- **My Reports (`/my-items`):** Filter own reports, edit via modal dialog, and delete with confirmation modal.
- **My Claims (`/my-claims`):** Status summary cards, filters, item status visibility, private proof messages, and decision guidance.

### Admin Workspace (`/admin`)
- **Overview:** Live statistics for items (lost/found, open/resolved) and claims (pending/approved/rejected), pending claim queue, and recent reports.
- **Manage Items:** Search and filter all reports, toggle open/resolved status, edit item details in a modal, and delete reports (with linked claim cleanup).
- **Review Claims:** Filter and search claims, view full private ownership proof in a detail modal, and approve or reject with confirmation dialogs. Approving a claim atomically marks the item `resolved` and automatically rejects competing pending claims for that item.

## Tech Stack

- **Frontend:** React 19, React Router 8, Vite 8, CSS custom properties (no heavy UI/icon libraries)
- **Backend:** Node.js, Express 4, MongoDB, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`

## Requirements

- Node.js 20.19+ (22.12+ recommended)
- npm
- MongoDB running locally at `mongodb://127.0.0.1:27017` (or a `MONGO_URI` in `backend/.env`)

## Run Locally

1. **Configure and start the backend** (PowerShell):

   ```powershell
   cd backend
   npm install
   Copy-Item .env.example .env
   ```

   Edit `backend/.env` with your own `JWT_SECRET` and distinct admin/student seed credentials (minimum 6-character passwords). Optional `SEED_ADMIN_NAME` and `SEED_STUDENT_NAME` configure display names.

   ```powershell
   npm run seed
   npm run dev
   ```

   The API runs on `http://127.0.0.1:5000` by default.

2. **Start the frontend** (in a second terminal):

   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env.local
   npm run dev
   ```

   Open the local URL printed by Vite. `VITE_API_URL` defaults to `http://127.0.0.1:5000/api`.

3. **Optional API smoke test** (with MongoDB and backend running):

   ```powershell
   cd backend
   npm run smoke
   ```

## Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Welcome landing page with live summary & recent reports |
| `/items` | Public | Search, filter, paginate, and browse campus reports |
| `/items/:id` | Public | Item details, claim submission, and owner/admin actions |
| `/login`, `/register` | Public | Sign in or create a student account |
| `/dashboard` | Signed in | Student overview, quick actions, and recent activity |
| `/report` | Signed in | Post a lost or found item |
| `/my-items` | Signed in | Manage, edit, and delete your own reports |
| `/my-claims` | Signed in | Track submitted private claims and decisions |
| `/admin` | Admin | Tabbed admin workspace (`overview`, `items`, `claims`) |

## API Endpoints

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Items:**
  - `GET /api/items` (supports optional `type`, `category`, `status`, `q`, `page`, `limit`)
  - `GET /api/items/mine` (auth)
  - `GET /api/items/:id` (optional auth; returns `myClaim` when signed in)
  - `POST /api/items` (auth)
  - `PATCH /api/items/:id` (owner or admin)
  - `DELETE /api/items/:id` (owner or admin; removes linked claims)
  - `PATCH /api/items/:id/status` (admin only)
- **Claims:**
  - `POST /api/claims` (auth; open found items only, one claim per user per item, cannot claim own item)
  - `GET /api/claims/mine` (auth)
  - `GET /api/claims` (admin only)
  - `PATCH /api/claims/:id/status` (admin only; approving resolves item & rejects competing pending claims)

## Project Structure

```text
backend/
  config/db.js              MongoDB connection
  controllers/              authController, itemController, claimController
  middleware/               auth (JWT + RBAC), errorHandler, loginRateLimit, validation
  models/                   User, Item, Claim schemas
  routes/                   authRoutes, itemRoutes, claimRoutes
  scripts/apiSmokeTest.js   Non-destructive API smoke test
  utils/AppError.js         Operational error class
  seed.js                   Idempotent seed script
  server.js                 Express app setup

frontend/src/
  components/               Icons, UI, Navbar, Footer, WorkspaceLayout, ProtectedRoute
  context/AuthContext.jsx   JWT session & global auth state
  lib/api.js                Fetch wrapper with auth header & 401 handling
  lib/constants.js          Shared categories, formatters, error helpers
  pages/                    Welcome, Auth, BrowseItems, ItemDetail, StudentDashboard,
                            ReportItem, MyItems, MyClaims, AdminDashboard, NotFound
  App.jsx                   Route table & public/workspace layouts
  main.jsx                  App entry point
  styles.css                Responsive design system
```

Keep real credentials and JWT secrets only in local `.env` files, never in committed files.

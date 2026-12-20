# CampusFind

CampusFind is a small campus lost-and-found app. Students can post lost or found items, browse reports, and send a private claim for an open found item. Admins review claim messages and approve or reject them.

The MVP uses React, Vite, React Router, Express, MongoDB, and JWT authentication. Item photos are outside the current scope.

## Requirements

- Node.js 22.12 or newer (Vite also supports Node.js 20.19+).
- npm.
- A local MongoDB server running at `mongodb://127.0.0.1:27017`, or a MongoDB URI set in `backend/.env`.

## Run locally

1. Configure the backend in PowerShell:

   ```powershell
   cd backend
   npm install
   Copy-Item .env.example .env
   ```

   Edit `backend/.env`. Set a unique JWT secret and different admin/student seed emails and passwords. Seed passwords must contain at least six characters. The seed script creates the demo users and sample items; it does not reset existing passwords.

2. Seed the database and start the API:

   ```powershell
   npm run seed
   npm run dev
   ```

   The API listens on `http://127.0.0.1:5000` by default.

3. In a second terminal, start the frontend:

   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env.local
   npm run dev
   ```

   Open the local URL printed by Vite. `VITE_API_URL` defaults to `http://127.0.0.1:5000/api`.

4. With MongoDB and the API running, you can check the demo endpoints from another terminal:

   ```powershell
   cd backend
   npm run smoke
   ```

   The smoke script logs in as the seeded student and admin, checks `/api/health`, `/api/auth/me`, item listing, and both claims views. It does not create or delete data.

## Manual demo checklist

Run this with MongoDB, the backend, and frontend active. Use separate browser profiles for the seeded student and admin accounts.

1. Open `/items`; confirm seeded lost and found items appear and the type filters work.
2. Open a found item as the student and send a claim message. Confirm the item owner cannot claim their own item.
3. Open `/my-claims` as the student; confirm the new claim is pending and its private message appears.
4. Sign in as the admin and open `/admin`; confirm the claim, claimant email, and proof message are visible.
5. Approve the claim. Confirm it moves to Approved, and the item is marked resolved. Check the student's `/my-claims` view.
6. As the student, post a lost item, edit it from `/my-items`, and delete it. Confirm the list updates after each action.
7. Sign out and open `/my-items`; confirm the app redirects to sign in. Sign in as a student and open `/admin`; confirm the app redirects away from the admin page.

## Main routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | CampusFind welcome page |
| `/items` | Public | Browse and filter lost/found posts |
| `/items/:id` | Public | Item details and claim form for open found items |
| `/login`, `/register` | Public | Sign in or create a student account |
| `/report` | Signed in | Post a lost or found item |
| `/my-items` | Signed in | View, edit, and delete your own reports |
| `/my-claims` | Signed in | View your private claim messages and decisions |
| `/admin` | Admin | Review private proof messages and approve/reject claims |

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/items`, `GET /api/items/mine`, `GET /api/items/:id`
- `POST /api/items`, `PATCH /api/items/:id`, `DELETE /api/items/:id`
- `PATCH /api/items/:id/status` (admin only)
- `POST /api/claims`, `GET /api/claims/mine`
- `GET /api/claims`, `PATCH /api/claims/:id/status` (admin only)

Claim messages are returned only to the claimant and admins. Each student can submit one claim per item. Approving a claim marks its item resolved.

## Important files

- `backend/server.js` — Express app and route mounting.
- `backend/config/db.js` — MongoDB connection.
- `backend/models/` — User, Item, and Claim schemas.
- `backend/controllers/` and `backend/routes/` — API handlers and endpoints.
- `backend/seed.js` — Idempotent local demo data setup.
- `backend/scripts/apiSmokeTest.js` — Non-destructive API smoke check.
- `frontend/src/App.jsx` — React Router route table.
- `frontend/src/context/AuthContext.jsx` — JWT session and user state.
- `frontend/src/lib/api.js` — Shared API client.
- `frontend/src/pages/` — Student and admin screens.

Environment files are ignored by Git. Keep real passwords and JWT secrets in local `.env` files, not in `.env.example` or committed files.

Vite's current Node.js requirements are documented in the [Vite getting started guide](https://vite.dev/guide/).

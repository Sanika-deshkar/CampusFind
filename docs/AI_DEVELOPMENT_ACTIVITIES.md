# AI-Assisted Development Activities – Code0 Involvement & Independent Verification

> **Assessment Context:** Frigga Cloud Labs — Software Developer Intern Assessment  
> **Project:** CampusFind – Smart Campus Lost & Found Management System (MERN Stack)  
> **Repository:** `sanika-deshkar/campusfind`  
> **Companion Docs:** [README](../README.md)

---

## Attribution & Tool-Role Transparency

To represent the development history accurately:

| Role / Tool | Actual Contribution |
|---|---|
| **Code0 (`Code-Zero <codezero@frigga.cloud>`)** | **Architecture planning, backend scaffolding & initial models (directly evidenced in Git); plus backend auth, REST APIs, seed & smoke-test tasks tracked in the Code0 plan.** Authored Plan `6b274ec49fdaa47ee652ea69` (`.code0/tasks/6b274ec49fdaa47ee652ea69.md`, later removed in commit `670b00c4`) and co-authored commits `d92d11f8`, `9e966778`, `43014ef2`, and `6a96e254`. |
| **Subsequent / Unattributed Implementation** | **CommonJS-to-ES-Modules migration, backend feature expansion, React/Vite frontend, and documentation.** Commits `19685fe1`, `801df604`, `2c161e4b`, `866fe6b0`, `40512478`, and `670b00c4` do **not** carry `Co-authored-by: Code-Zero` trailers, and the three frontend tasks remained unchecked (`[ ]`) in the archived Code0 task note. *(Document any additional AI tool used for those commits separately if applicable.)* |
| **Developer (Independent Verification)** | Reviewed generated structure, schemas, configuration, routes, controllers, ownership rules, seed/smoke-test scripts, and frontend integration rather than assuming AI-generated code was automatically correct. |

> **Evidence Note:**  
> - **Direct Git attribution (`Co-authored-by: Code-Zero <codezero@frigga.cloud>`):** Verified via `git log` for commits `d92d11f8` (`backend/package.json`, `backend/server.js`, `backend/middleware/errorHandler.js`, `backend/utils/AppError.js`, `.code0/tasks/6b274ec49fdaa47ee652ea69.md`), `9e966778` (`backend/models/User.js`), `43014ef2` (`backend/.env.example`), and `6a96e254` (`backend/models/Item.js`, `backend/models/Claim.js`).  
> - **Archived Code0 plan history:** Preserved in Git via `git show d92d11f8:.code0/tasks/6b274ec49fdaa47ee652ea69.md` and `git show 2c161e4b:.code0/tasks/6b274ec49fdaa47ee652ea69.md`. The full external plan file referenced under `~/.code0/plans/` lives outside this repository and was not inspected during this documentation pass.  
> - **Plan checklist & developer summary (without Git co-author trailers):** Activities 3–5 were checked `[x]` in the Code0 task checklist in commit `2c161e4b` and listed in the developer's README summary table, while their implementing commits (`19685fe1`, `801df604`) lack `Co-authored-by: Code-Zero` trailers. That distinction is called out explicitly under each activity below.

---

## Activity Summary

| # | Development Activity | Classification | Evidence Basis |
|---|---|---|---|
| 1 | Backend Setup & Architecture Planning | Planning & scaffolding | Direct Git (`d92d11f8`, `43014ef2`) + Plan `6b274ec49fdaa47ee652ea69` |
| 2 | Database Models & Schema Design | Implementation | Direct Git (`9e966778`, `6a96e254`) + Plan `6b274ec49fdaa47ee652ea69` |
| 3 | Authentication, Password Hashing & RBAC | Implementation *(developer-reported / checklist)* | Plan checklist (`2c161e4b`) + developer summary *(no co-author trailer)* |
| 4 | Item & Claim REST APIs | Implementation *(developer-reported / checklist)* | Plan checklist (`2c161e4b`) + developer summary *(no co-author trailer)* |
| 5 | Seed Data, Smoke Testing & Verification Scope | Scripting & verification | Plan checklist (`2c161e4b`) + developer summary *(no co-author trailer)* |

---

## Activity 1: Backend Setup and Architecture Planning

- **Classification:** Architecture planning & backend scaffolding *(direct Code0 Git attribution)*
- **Objective:** Inspect the initial CampusFind repository, propose a beginner-friendly MERN architecture with MongoDB collections, REST APIs, and a 2-day implementation plan, and scaffold the Express server foundation with centralized error handling and environment configuration.
- **How Code0 Was Used:**
  - Created Plan `6b274ec49fdaa47ee652ea69` (`.code0/tasks/6b274ec49fdaa47ee652ea69.md`) from the planning prompt requiring architecture recommendations and approval before generating files.
  - After approval, generated the initial backend scaffold in commit `d92d11f8` (`code0: task 173d74da`) and environment template in commit `43014ef2` (`code0: task .env.example`), both co-authored by `Code-Zero <codezero@frigga.cloud>`.
- **What Was Inspected or Created:**
  - `backend/package.json` with `express`, `mongoose`, `cors`, `dotenv`, `jsonwebtoken`, `bcryptjs`, and `nodemon`.
  - Initial `backend/server.js` (CommonJS) with `cors()`, `express.json()`, `/api/health`, 404 forwarding through `AppError`, centralized `errorHandler`, and MongoDB startup connection.
  - `backend/utils/AppError.js` for operational HTTP errors (`statusCode`, `isOperational`, `details`).
  - `backend/middleware/errorHandler.js` handling `AppError`, Mongoose `ValidationError`, `MongoNetworkError`, `JsonWebTokenError`, and generic `500` responses.
  - Initial `backend/.env.example` defining `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `BCRYPT_SALT_ROUNDS`.
- **What Was Independently Verified (Source & Git Inspection):**
  - Verified via `git show` that `d92d11f8` and `43014ef2` introduced these exact scaffold files under Plan `6b274ec49fdaa47ee652ea69`.
  - Confirmed current `backend/server.js` mounts `/api/auth`, `/api/items`, and `/api/claims`, delegates connection setup to `backend/config/db.js`, and routes unmatched paths to `AppError("Not found", 404)`.
  - Confirmed `backend/.env.example` contains placeholder values only and real `.env` files are excluded via `.gitignore`.
- **Actual Outcome:** Established the Express server structure, error-handling pattern, and configuration template that underpin the completed backend. Subsequent commits migrated the backend from CommonJS to ES Modules (`"type": "module"`), extracted `backend/config/db.js`, added `seed` and `smoke` npm scripts, and extended `.env.example` with seed and smoke-test variables.
- **Relevant Files and Modules:**
  - `backend/server.js`
  - `backend/config/db.js` *(added post-scaffold in `801df604`)*
  - `backend/package.json`
  - `backend/.env.example`
  - `backend/utils/AppError.js`
  - `backend/middleware/errorHandler.js`
  - `.code0/tasks/6b274ec49fdaa47ee652ea69.md` *(historical; visible via `git show d92d11f8:...`, removed in `670b00c4`)*

---

## Activity 2: Database Models and MongoDB Schema Design

- **Classification:** Schema implementation *(direct Code0 Git attribution)*
- **Objective:** Create Mongoose schemas for CampusFind's three core collections (`users`, `items`, `claims`) with validation rules, secure password hashing, relational references, and duplicate-claim prevention.
- **How Code0 Was Used:**
  - Created `backend/models/User.js` in commit `9e966778` (`code0: task Add User model`).
  - Created `backend/models/Item.js` and `backend/models/Claim.js` in commit `6a96e254` (`Add User, Item, Claim models`, `task b7e4a3c1`).
  - Both commits carry `Co-authored-by: Code-Zero <codezero@frigga.cloud>`.
- **What Was Inspected or Created:**
  - **`User` schema:** `email` (unique, lowercase, regex-validated), `password` (minlength `6`), `role` (`student` | `admin`, default `student`), `createdAt`, `pre("save")` `bcryptjs` hashing hook, and `comparePassword` method.
  - **`Item` schema:** `title`, `description`, `location`, `owner` (`ObjectId` ref `User`), `isPublic`, `createdAt`, `updatedAt`, and `pre("save")` timestamp update hook.
  - **`Claim` schema:** `item` (`ObjectId` ref `Item`), `claimer` (`ObjectId` ref `User`), `message`, `status` (`pending` | `approved` | `rejected`, default `pending`), `createdAt`, and unique compound index `{ item: 1, claimer: 1 }`.
- **What Was Independently Verified (Source & Git Inspection):**
  - Diffed `6a96e254..HEAD` across all three model files to distinguish initial Code0 output from later refinements.
  - Confirmed `User.js` was expanded to add `name` (`maxlength: 80`) and configurable `BCRYPT_SALT_ROUNDS` (default `10`).
  - Confirmed `Item.js` was expanded to add `type` (`lost` | `found`), `category` (`maxlength: 60`), `status` (`open` | `resolved`), and explicit `maxlength` validators.
  - Confirmed `Claim.js` was expanded to require `message` (`maxlength: 1000`) and add `adminNote` (`maxlength: 500`), `reviewedBy` (`ObjectId` ref `User`), and `reviewedAt` (`Date`), while preserving the unique `{ item: 1, claimer: 1 }` index.
  - Confirmed `backend/config/db.js` reads `process.env.MONGO_URI` with local fallback `mongodb://127.0.0.1:27017/campusfind`; no Atlas-specific code is hardcoded in the repo.
- **Actual Outcome:** Delivered the three core Mongoose schemas and duplicate-claim index, which were subsequently converted to ES Modules and extended to support the complete CampusFind lost/found and pickup-coordination workflows.
- **Relevant Files and Modules:**
  - `backend/models/User.js`
  - `backend/models/Item.js`
  - `backend/models/Claim.js`
  - `backend/config/db.js`

---

## Activity 3: Authentication, Password Hashing and Role-Based Authorization

- **Classification:** Implementation & review *(tracked in Code0 plan checklist & developer summary; commit lacks `Co-authored-by: Code-Zero` trailer)*
- **Objective:** Implement JWT authentication, secure student registration and login, live role verification, and role-based access control middleware.
- **How Code0 Was Used:**
  - Tracked as *"Implement JWT auth and RBAC middleware"* in Plan `6b274ec49fdaa47ee652ea69` (marked `[x]` in commit `2c161e4b`) and documented by the developer as Code0-assisted for JWT auth, password hashing, and RBAC.
  - *Provenance note:* Commit `19685fe1` (`Backend initialization`) does not include a `Co-authored-by: Code-Zero` trailer, so exact line-level Code0 output versus manual/other-tool edits cannot be proven from Git trailers alone.
- **What Was Inspected or Analyzed:**
  - `backend/middleware/auth.js`: `generateToken`, `verifyToken`, `auth` (verifies Bearer JWT and queries `User.findById(decoded.userId).select("_id role")` so role changes and deleted accounts apply immediately), `optionalAuth`, and `requireAdmin`.
  - `backend/controllers/authController.js`: `register` (hardcodes `role: "student"` and returns `409` on duplicate email), `login` (bcrypt verification via `comparePassword`), and `me`.
  - `backend/routes/authRoutes.js`: mounts `/register`, `/login` (protected by `loginRateLimit`), and `/me` (protected by `auth`).
  - `backend/middleware/loginRateLimit.js`: in-memory IP limiter (`10` attempts / `15` minutes, max `10000` tracked IPs, `429` with `Retry-After`).
  - `backend/middleware/validation.js`: `validateObjectId` rejecting invalid MongoDB ObjectIds with `400`.
- **What Was Independently Verified (Source Inspection):**
  - Confirmed `formatUser` strips `password` from all auth API responses.
  - Confirmed public registration cannot escalate privileges because `role: "student"` is hardcoded server-side.
  - Confirmed `auth` and `optionalAuth` validate Bearer header syntax and perform live user lookups.
  - Confirmed `loginRateLimit` is wired onto `POST /api/auth/login` and accurately noted in `README.md` as in-memory (resets on restart).
- **Actual Outcome:** Token handling, password hashing, role restrictions, and ObjectId validation are consistently enforced on the backend. Frontend `localStorage` token storage (`campusfind_token`) is transparently listed as a current limitation in `README.md`.
- **Relevant Files and Modules:**
  - `backend/middleware/auth.js`
  - `backend/middleware/loginRateLimit.js`
  - `backend/middleware/validation.js`
  - `backend/controllers/authController.js`
  - `backend/routes/authRoutes.js`

---

## Activity 4: Item and Claim REST APIs

- **Classification:** Implementation & review *(tracked in Code0 plan checklist & developer summary; commits lack `Co-authored-by: Code-Zero` trailers)*
- **Objective:** Implement REST endpoints for browsing/filtering public items, owner-scoped item management, private claim submission, and admin approval/rejection with pickup coordination.
- **How Code0 Was Used:**
  - Tracked as *"Implement items APIs with ownership rules"* and *"Implement claims APIs with privacy and duplicate prevention"* in Plan `6b274ec49fdaa47ee652ea69` (marked `[x]` in commit `2c161e4b`) and documented by the developer as Code0-assisted.
  - *Provenance note:* Commits `801df604` (`Complete backend API implementation`) and `866fe6b0` (UI, workflow, filtering, and pickup-details refinement) do not carry `Co-authored-by: Code-Zero` trailers.
- **What Was Inspected or Analyzed:**
  - `backend/controllers/itemController.js` & `backend/routes/itemRoutes.js`:
    - `GET /api/items`: filters public items by `type`, `category`, `status`, and ReDoS-safe `escapeRegex()` keyword search `q`; supports optional `page` and `limit` (capped at `50`).
    - `GET /api/items/mine`: returns current user's items.
    - `GET /api/items/:id`: uses `optionalAuth`, hides non-public items from unauthorized users, and includes `myClaim` when signed in.
    - `POST /api/items`, `PATCH /api/items/:id` (whitelisted `editableFields`), `DELETE /api/items/:id` (cascades `Claim.deleteMany({ item })`), and admin-only `PATCH /api/items/:id/status`.
  - `backend/controllers/claimController.js` & `backend/routes/claimRoutes.js`:
    - `POST /api/claims`: allows claims only on public, `open`, `found` items not owned by the claimant; maps duplicate-key error `11000` to `409 Conflict`.
    - `GET /api/claims/mine`: populates `item` and `reviewedBy`, returning `reviewedBy` contact info **only** when `status === "approved"`.
    - `GET /api/claims` & `PATCH /api/claims/:id/status`: admin-only; approval uses conditional `findOneAndUpdate` to mark the claim `approved`, mark the item `resolved`, auto-reject competing pending claims, and roll back the claim to `pending` (`409`) if the item is no longer `open`.
- **What Was Independently Verified (Source Inspection):**
  - Confirmed mass-assignment protection via `editableFields = ["type", "category", "title", "description", "location"]`.
  - Confirmed `isOwnerOrAdmin` checks guard item updates, deletions, and private item reads.
  - Confirmed `deleteItem` cascades deletion of linked claims before deleting the item.
  - Confirmed `escapeRegex()` neutralizes regex metacharacters in `q`.
  - Confirmed `getMyClaims` nulls `reviewedBy` unless `obj.status === "approved"`.
  - Confirmed `decideClaim` handles concurrent/stale item resolution via conditional updates and rollback without requiring a replica set.
- **Actual Outcome:** Item and claim routes, controllers, ownership guards, privacy scoping, duplicate-claim protection, and race-safe claim approval match the documented API contract in `README.md`.
- **Relevant Files and Modules:**
  - `backend/controllers/itemController.js`
  - `backend/controllers/claimController.js`
  - `backend/routes/itemRoutes.js`
  - `backend/routes/claimRoutes.js`

---

## Activity 5: Seed Data, API Smoke Testing and Verification Scope

- **Classification:** Scripting & QA inspection *(tracked in Code0 plan checklist & developer summary; commit lacks `Co-authored-by: Code-Zero` trailer)*
- **Objective:** Provide an idempotent seed script for demo accounts and sample items alongside a non-destructive API smoke-test script, and maintain an honest record of executed vs. unexecuted checks.
- **How Code0 Was Used:**
  - Tracked as *"Seed data and API smoke test"* in Plan `6b274ec49fdaa47ee652ea69` (marked `[x]` in commit `2c161e4b`) and documented by the developer as Code0-generated.
  - *Provenance note:* Added in commit `801df604`, which does not carry a `Co-authored-by: Code-Zero` trailer.
- **What Was Inspected or Analyzed:**
  - `backend/seed.js`: validates required `SEED_*` environment variables, rejects matching admin/student emails, creates or syncs admin/student accounts idempotently, and upserts 6 sample lost/found items using `$setOnInsert`.
  - `backend/scripts/apiSmokeTest.js` (`npm run smoke`): uses Node's built-in `fetch` and `node:assert/strict` to verify `GET /api/health`, student login + `GET /api/auth/me` (`role === "student"`), `GET /api/items`, `GET /api/claims/mine`, and admin login + `GET /api/claims`.
  - `backend/package.json`: `"test": "echo \"no tests\" && exit 0"` — **no automated unit or integration test suite (e.g., Jest, Supertest, React Testing Library) is configured in this repository.**
  - `frontend/package.json`: exposes `dev`, `build`, and `preview`; no test script is configured.
- **What Was Independently Verified (Source Inspection Only):**
  - Confirmed `seed.js` reads credentials exclusively from environment variables and disconnects Mongoose inside `finally`.
  - Confirmed `apiSmokeTest.js` is non-destructive (read-only checks after login; does not create, update, or delete items/claims).
  - **Not executed during this documentation pass:** Neither `npm run smoke` nor `npm run build` was re-run while writing this document, and no live MongoDB instance was started. Any runtime execution output submitted for assessment should be attached from the developer's own run logs.
- **Actual Outcome:** The repository contains working seed and smoke-test scripts matching the documented endpoints, with clear transparency that formal automated unit/integration test suites remain a future improvement.
- **Relevant Files and Modules:**
  - `backend/seed.js`
  - `backend/scripts/apiSmokeTest.js`
  - `backend/package.json`
  - `backend/.env.example`

---

## Summary of Remaining Items & Attribution Boundaries (Honest Baseline)

- **Work not attributed to Code0:** The React/Vite frontend (`frontend/`, commits `2c161e4b` and `866fe6b0`), whose three checklist items remained unchecked (`[ ]`) in `.code0/tasks/6b274ec49fdaa47ee652ea69.md`; the CommonJS-to-ES-Modules migration and post-scaffold model/API expansion; README expansion (`40512478`); and metadata cleanup (`670b00c4`).
- **Missing or external evidence:**
  - Commits `19685fe1` and `801df604` lack `Co-authored-by: Code-Zero` trailers; confirm against your local `~/.code0/plans/` archive if exact provenance is requested.
  - No `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/DATABASE.md`, or `docs/SECURITY.md` companion docs exist — all architecture, API, DB, and security documentation is consolidated in [`README.md`](../README.md).
  - No MongoDB Atlas-specific config file exists in the repository; Atlas connectivity depends solely on `MONGO_URI` in a gitignored `.env`.
  - UI screenshots are embedded in [`README.md`](../README.md) via GitHub-hosted assets rather than committed locally under `docs/screenshots/`, and automated Jest/Supertest/RTL test suites remain future improvements.

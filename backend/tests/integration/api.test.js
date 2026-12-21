import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import User from "../../models/User.js";
import Item from "../../models/Item.js";
import Claim from "../../models/Claim.js";
import { clearDatabase, startTestDatabase } from "../helpers/mongoTestServer.js";

let db;
let app;

const registerUser = async (overrides = {}) => {
  const payload = {
    name: overrides.name ?? "Test Student",
    email: overrides.email ?? "student@campus.edu",
    password: overrides.password ?? "secret123",
    ...(overrides.role ? { role: overrides.role } : {})
  };
  const res = await request(app).post("/api/auth/register").send(payload);
  return res;
};

const createAdmin = async (email = "admin@campus.edu", password = "adminpassword1") => {
  const user = await User.create({ name: "Campus Admin", email, password, role: "admin" });
  const login = await request(app).post("/api/auth/login").send({ email, password });
  return { user, token: login.body.token };
};

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-jwt-secret-that-is-at-least-32-bytes-long";
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.DISABLE_RATE_LIMIT = "true";
  db = await startTestDatabase();
  await Promise.all([User.syncIndexes(), Item.syncIndexes(), Claim.syncIndexes()]);
  app = createApp({ corsOrigins: ["http://localhost:5173"] });
});

afterAll(async () => {
  if (db) await db.stop();
});

beforeEach(async () => {
  await clearDatabase();
});

describe("health, security headers, CORS, and error handling", () => {
  it("reports healthy status when connected to MongoDB and sets security headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: "ok",
      service: "campusfind-backend",
      database: "connected"
    });
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("blocks disallowed CORS origins and allows configured origins", async () => {
    const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

    const denied = await request(app).get("/api/health").set("Origin", "https://evil.example.com");
    expect(denied.status).toBe(403);
  });

  it("returns 400 for malformed JSON, 413 for oversized payloads, and 404 for unknown routes", async () => {
    const badJson = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{invalid");
    expect(badJson.status).toBe(400);

    const large = await request(app)
      .post("/api/auth/login")
      .send({ email: "a@b.com", password: "x".repeat(120 * 1024) });
    expect(large.status).toBe(413);

    const missing = await request(app).get("/api/does-not-exist");
    expect(missing.status).toBe(404);
  });
});

describe("authentication, RBAC, and logout revocation", () => {
  it("registers students while blocking privilege escalation and hides password", async () => {
    const res = await registerUser({ role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("student");
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.token).toBeTruthy();

    const dup = await registerUser();
    expect(dup.status).toBe(409);
  });

  it("rejects passwords exceeding 72 characters", async () => {
    const res = await registerUser({ password: "p".repeat(73) });
    expect(res.status).toBe(400);
  });

  it("revokes JWT immediately after POST /api/auth/logout", async () => {
    const reg = await registerUser();
    const token = reg.body.token;

    const beforeLogout = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(beforeLogout.status).toBe(200);

    const logout = await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${token}`);
    expect(logout.status).toBe(204);

    const afterLogout = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });

  it("blocks students from admin endpoints with 403", async () => {
    const reg = await registerUser();
    const res = await request(app).get("/api/claims").set("Authorization", `Bearer ${reg.body.token}`);
    expect(res.status).toBe(403);
  });
});

describe("items API, filtering, validation, ownership, and stats", () => {
  it("validates category enum, rejects non-string injection payloads, and enforces ownership", async () => {
    const owner = await registerUser({ email: "owner@campus.edu" });
    const other = await registerUser({ email: "other@campus.edu" });

    const badCat = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${owner.body.token}`)
      .send({ type: "found", category: "InvalidCategory", title: "Keys", location: "Hall" });
    expect(badCat.status).toBe(400);

    const objInjection = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${owner.body.token}`)
      .send({ type: "found", category: "Electronics", title: { $gt: "" }, location: "Hall" });
    expect(objInjection.status).toBe(400);

    const created = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${owner.body.token}`)
      .send({ type: "found", category: "Electronics", title: "Blue Earbuds", location: "Library" });
    expect(created.status).toBe(201);
    const itemId = created.body.item._id;

    // Mass-assignment attempt ignored
    const patchOwner = await request(app)
      .patch(`/api/items/${itemId}`)
      .set("Authorization", `Bearer ${owner.body.token}`)
      .send({ title: "Updated Earbuds", status: "resolved", owner: other.body.user.id });
    expect(patchOwner.status).toBe(200);
    expect(patchOwner.body.item.title).toBe("Updated Earbuds");
    expect(patchOwner.body.item.status).toBe("open");
    expect(patchOwner.body.item.owner).toBe(owner.body.user.id);

    // Other student cannot edit or delete
    const forbidden = await request(app)
      .patch(`/api/items/${itemId}`)
      .set("Authorization", `Bearer ${other.body.token}`)
      .send({ title: "Hijacked" });
    expect(forbidden.status).toBe(403);

    const invalidId = await request(app).get("/api/items/not-a-valid-id");
    expect(invalidId.status).toBe(400);
  });

  it("supports ReDoS-safe regex search, pagination, and /api/items/stats", async () => {
    const user = await registerUser();
    const token = user.body.token;
    await request(app).post("/api/items").set("Authorization", `Bearer ${token}`).send({
      type: "found",
      category: "Electronics",
      title: "USB-C Charger (65W)",
      location: "Library"
    });
    await request(app).post("/api/items").set("Authorization", `Bearer ${token}`).send({
      type: "lost",
      category: "Books",
      title: "Calculus Textbook",
      location: "Science Wing"
    });

    const regexSafe = await request(app).get("/api/items").query({ q: "(65W" });
    expect(regexSafe.status).toBe(200);
    expect(regexSafe.body.items).toHaveLength(1);
    expect(regexSafe.body.items[0].title).toBe("USB-C Charger (65W)");

    const paged = await request(app).get("/api/items").query({ page: 1, limit: 1 });
    expect(paged.body.items).toHaveLength(1);
    expect(paged.body.pagination).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });

    const stats = await request(app).get("/api/items/stats");
    expect(stats.status).toBe(200);
    expect(stats.body.stats).toEqual({ total: 2, openLost: 1, openFound: 1, resolved: 0 });
  });
});

describe("claims privacy, transactions, invariants, and cascade delete", () => {
  it("enforces duplicate prevention, self-claim block, privacy, atomic approval, auto-reject, and invariants", async () => {
    const admin = await createAdmin();
    const poster = await registerUser({ email: "poster@campus.edu" });
    const claimant1 = await registerUser({ email: "c1@campus.edu", name: "Claimant One" });
    const claimant2 = await registerUser({ email: "c2@campus.edu", name: "Claimant Two" });

    const itemRes = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${poster.body.token}`)
      .send({ type: "found", category: "Accessories", title: "Silver Watch", location: "Auditorium" });
    const itemId = itemRes.body.item._id;

    // Self-claim blocked
    const selfClaim = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${poster.body.token}`)
      .send({ itemId, message: "It is mine" });
    expect(selfClaim.status).toBe(403);

    // Valid claims from two students
    const c1 = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimant1.body.token}`)
      .send({ itemId, message: "Engraved initials AS on the back." });
    expect(c1.status).toBe(201);

    const dup = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimant1.body.token}`)
      .send({ itemId, message: "Trying again." });
    expect(dup.status).toBe(409);

    const c2 = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimant2.body.token}`)
      .send({ itemId, message: "Brown leather strap." });
    expect(c2.status).toBe(201);

    // Changing item type after claims exist is blocked
    const flipType = await request(app)
      .patch(`/api/items/${itemId}`)
      .set("Authorization", `Bearer ${poster.body.token}`)
      .send({ type: "lost" });
    expect(flipType.status).toBe(409);

    // Pending claim hides reviewing admin contact info
    const pendingMine = await request(app)
      .get("/api/claims/mine")
      .set("Authorization", `Bearer ${claimant1.body.token}`);
    expect(pendingMine.body.claims[0].reviewedBy).toBeNull();

    // Admin approves claimant1 atomically -> resolves item & auto-rejects claimant2
    const approve = await request(app)
      .patch(`/api/claims/${c1.body.claim._id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved", adminNote: "Pick up at Room 102 with Student ID." });
    expect(approve.status).toBe(200);
    expect(approve.body.autoRejectedCount).toBe(1);
    expect(approve.body.claim.item.status).toBe("resolved");

    // Approved claim reveals reviewedBy contact; rejected claim keeps reviewedBy null
    const c1After = await request(app)
      .get("/api/claims/mine")
      .set("Authorization", `Bearer ${claimant1.body.token}`);
    expect(c1After.body.claims[0].status).toBe("approved");
    expect(c1After.body.claims[0].reviewedBy.email).toBe("admin@campus.edu");
    expect(c1After.body.claims[0].adminNote).toBe("Pick up at Room 102 with Student ID.");

    const c2After = await request(app)
      .get("/api/claims/mine")
      .set("Authorization", `Bearer ${claimant2.body.token}`);
    expect(c2After.body.claims[0].status).toBe("rejected");
    expect(c2After.body.claims[0].reviewedBy).toBeNull();

    // Reopening an item with an approved claim is blocked
    const reopen = await request(app)
      .patch(`/api/items/${itemId}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "open" });
    expect(reopen.status).toBe(409);

    // Deleting the item cascades deletion of all linked claims
    const del = await request(app)
      .delete(`/api/items/${itemId}`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(del.status).toBe(204);
    expect(await Claim.countDocuments({ item: itemId })).toBe(0);
    expect(await Item.countDocuments({ _id: itemId })).toBe(0);
  });
});

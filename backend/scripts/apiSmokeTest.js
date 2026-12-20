import assert from "node:assert/strict";
import dotenv from "dotenv";

dotenv.config();

const baseUrl = process.env.API_BASE_URL || "http://127.0.0.1:5000";

const request = async (path, options = {}) => {
  const response = await fetch(new URL(path, baseUrl), options);
  const body = response.status === 204 ? null : await response.json();
  assert.equal(response.ok, true, `${options.method || "GET"} ${path} returned ${response.status}`);
  return body;
};

const login = async (email, password) => {
  assert.ok(email && password, "Seed credentials must be set before running the smoke test");
  const body = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  assert.ok(body.token, "Login response must include a token");
  return body.token;
};

const run = async () => {
  const health = await request("/api/health");
  assert.equal(health.status, "ok");

  const studentToken = await login(process.env.SEED_STUDENT_EMAIL, process.env.SEED_STUDENT_PASSWORD);
  const studentHeaders = { Authorization: `Bearer ${studentToken}` };
  const me = await request("/api/auth/me", { headers: studentHeaders });
  assert.equal(me.user.role, "student");
  const items = await request("/api/items");
  assert.ok(Array.isArray(items.items));
  await request("/api/claims/mine", { headers: studentHeaders });

  const adminToken = await login(process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD);
  const claims = await request("/api/claims", {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.ok(Array.isArray(claims.claims));
  console.log("API smoke test passed: health, auth, items, and claims.");
};

try {
  await run();
} catch (err) {
  console.error(`API smoke test failed: ${err.message}`);
  process.exitCode = 1;
}

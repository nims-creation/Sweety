// Basic API tests for auth and readings
// Run with: npm test (from the server directory)
// Note: These tests use a real DB connection – make sure your .env is configured.
// For CI you can point to a test database via TEST_DB_NAME.

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

// We import supertest dynamically so Jest can resolve it correctly as ESM
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db.js";

// A unique email so parallel runs don't clash
const email = `test_${Date.now()}@sweety.app`;
const password = "TestPass99";
let token = "";
let readingId = null;

// ─── Auth ────────────────────────────────────────────────────────────────────

describe("POST /api/auth/register", () => {
  it("creates a new user and returns a token", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Tester", email, password });

    assert.equal(res.status, 201);
    assert.ok(res.body.token, "Should return a JWT token");
    token = res.body.token;
  });

  it("rejects duplicate email with 409", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Tester", email, password });

    assert.equal(res.status, 409);
  });

  it("rejects short password with 422", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "X", email: "x@x.com", password: "abc" });

    assert.equal(res.status, 422);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with correct credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  it("rejects wrong password with 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "wrong" });

    assert.equal(res.status, 401);
  });
});

// ─── Readings ────────────────────────────────────────────────────────────────

const today = new Date().toISOString().slice(0, 10);

describe("POST /api/readings", () => {
  it("creates a reading", async () => {
    const res = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({ date: today, slot: "Morning (fasting)", value: 95 });

    assert.equal(res.status, 201);
    assert.equal(res.body.value, 95);
    readingId = res.body.id;
  });

  it("rejects duplicate slot on the same day with 409", async () => {
    const res = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({ date: today, slot: "Morning (fasting)", value: 100 });

    assert.equal(res.status, 409);
  });

  it("rejects future date with 422", async () => {
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const res = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({ date: future.toISOString().slice(0, 10), slot: "After lunch", value: 110 });

    assert.equal(res.status, 422);
  });

  it("rejects value out of range with 422", async () => {
    const res = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({ date: today, slot: "After dinner", value: 20 });

    assert.equal(res.status, 422);
  });

  it("rejects unauthenticated request with 401", async () => {
    const res = await request(app)
      .post("/api/readings")
      .send({ date: today, slot: "After breakfast", value: 110 });

    assert.equal(res.status, 401);
  });
});

describe("GET /api/readings", () => {
  it("returns readings for the logged-in user", async () => {
    const res = await request(app)
      .get("/api/readings")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.readings));
    assert.ok(res.body.readings.length >= 1);
  });
});

describe("PUT /api/readings/:id", () => {
  it("updates a reading value", async () => {
    const res = await request(app)
      .put(`/api/readings/${readingId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ date: today, slot: "Morning (fasting)", value: 88 });

    assert.equal(res.status, 200);
    assert.equal(res.body.value, 88);
  });
});

describe("DELETE /api/readings/:id", () => {
  it("deletes the reading", async () => {
    const res = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(res.status, 200);
  });

  it("returns 404 for a reading that no longer exists", async () => {
    const res = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(res.status, 404);
  });
});

// ─── Reports ─────────────────────────────────────────────────────────────────

describe("GET /api/reports/daily", () => {
  it("returns a summary for today", async () => {
    const res = await request(app)
      .get(`/api/reports/daily?date=${today}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.ok("summary" in res.body);
  });
});

// Cleanup test data
after(async () => {
  await pool.query("DELETE FROM users WHERE email = $1", [email]);
  await pool.end();
});

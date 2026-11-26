// Seed script: creates a demo user + 60 days of sample readings
// Usage: node src/seed.js

import pool from "./db.js";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const DEMO = {
  name: "Demo User",
  email: "demo@sweety.app",
  password: "Demo1234",
};

const SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

async function main() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Upsert the demo user
    const hash = await bcrypt.hash(DEMO.password, 12);
    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [DEMO.name, DEMO.email, hash]
    );
    const userId = userRes.rows[0].id;

    // Delete existing demo readings so we can re-seed cleanly
    await client.query("DELETE FROM readings WHERE user_id = $1", [userId]);

    // Insert readings for the past 60 days
    const today = new Date();
    let inserted = 0;

    for (let i = 60; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);

      // Randomly use 2–4 slots each day
      const shuffled = [...SLOTS].sort(() => Math.random() - 0.5);
      const dailySlots = shuffled.slice(0, 2 + Math.floor(Math.random() * 3));

      for (const slot of dailySlots) {
        const value = 80 + Math.floor(Math.random() * 180); // 80–260
        await client.query(
          "INSERT INTO readings (user_id, date, slot, value) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
          [userId, dateStr, slot, value]
        );
        inserted++;
      }
    }

    await client.query("COMMIT");
    console.log(`Seed complete. Created demo user (${DEMO.email}) with ${inserted} readings.`);
    console.log(`Password: ${DEMO.password}`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Seed failed:", err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();

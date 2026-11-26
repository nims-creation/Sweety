import { Router } from "express";
import { body, query as qv } from "express-validator";
import pool from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// The 4 allowed time slots (order matters for display)
export const SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

// ─── Helpers ────────────────────────────────────────────────────────────────

function todayUTC() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

// ─── Validation chain shared by create and update ───────────────────────────

const readingRules = [
  body("date")
    .notEmpty()
    .withMessage("Date is required.")
    .isISO8601()
    .withMessage("Date must be a valid date.")
    .custom((val) => {
      if (val > todayUTC()) throw new Error("Date cannot be in the future.");
      return true;
    }),
  body("slot")
    .notEmpty()
    .withMessage("Time slot is required.")
    .isIn(SLOTS)
    .withMessage(`Slot must be one of: ${SLOTS.join(", ")}.`),
  body("value")
    .notEmpty()
    .withMessage("Please enter a glucose value.")
    .isInt({ min: 40, max: 600 })
    .withMessage("Value must be between 40 and 600 mg/dl."),
];

// ─── GET /api/readings ───────────────────────────────────────────────────────

router.get(
  "/",
  requireAuth,
  [
    qv("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer."),
    qv("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1–100."),
  ],
  validate,
  async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    try {
      const countResult = await pool.query(
        "SELECT COUNT(*) FROM readings WHERE user_id = $1",
        [req.user.id]
      );
      const total = parseInt(countResult.rows[0].count);

      const { rows } = await pool.query(
        `SELECT id, date, slot, value
         FROM readings
         WHERE user_id = $1
         ORDER BY date DESC, array_position($2::text[], slot)
         LIMIT $3 OFFSET $4`,
        [req.user.id, SLOTS, limit, offset]
      );

      res.json({
        readings: rows,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (err) {
      console.error("GET readings error:", err.message);
      res.status(500).json({ error: "Could not load readings." });
    }
  }
);

// ─── POST /api/readings ──────────────────────────────────────────────────────

router.post("/", requireAuth, readingRules, validate, async (req, res) => {
  const { date, slot, value } = req.body;
  const userId = req.user.id;

  try {
    // Check: max 4 readings per day
    const countRes = await pool.query(
      "SELECT COUNT(*) FROM readings WHERE user_id = $1 AND date = $2",
      [userId, date]
    );
    if (parseInt(countRes.rows[0].count) >= 4) {
      return res
        .status(409)
        .json({ error: "You can add only 4 readings per day." });
    }

    // Check: one reading per slot per day
    const slotRes = await pool.query(
      "SELECT id FROM readings WHERE user_id = $1 AND date = $2 AND slot = $3",
      [userId, date, slot]
    );
    if (slotRes.rows.length > 0) {
      return res
        .status(409)
        .json({ error: `You already have a "${slot}" reading for this date.` });
    }

    const { rows } = await pool.query(
      "INSERT INTO readings (user_id, date, slot, value) VALUES ($1, $2, $3, $4) RETURNING id, date, slot, value",
      [userId, date, slot, Number(value)]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("POST reading error:", err.message);
    res.status(500).json({ error: "Could not save the reading." });
  }
});

// ─── PUT /api/readings/:id ───────────────────────────────────────────────────

router.put("/:id", requireAuth, readingRules, validate, async (req, res) => {
  const { id } = req.params;
  const { date, slot, value } = req.body;
  const userId = req.user.id;

  try {
    // Make sure the reading belongs to this user
    const existing = await pool.query(
      "SELECT id FROM readings WHERE id = $1 AND user_id = $2",
      [id, userId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Reading not found." });
    }

    // Check slot conflict (excluding the reading being edited)
    const slotRes = await pool.query(
      "SELECT id FROM readings WHERE user_id = $1 AND date = $2 AND slot = $3 AND id != $4",
      [userId, date, slot, id]
    );
    if (slotRes.rows.length > 0) {
      return res
        .status(409)
        .json({ error: `You already have a "${slot}" reading for this date.` });
    }

    const { rows } = await pool.query(
      `UPDATE readings
       SET date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, date, slot, value`,
      [date, slot, Number(value), id, userId]
    );

    res.json(rows[0]);
  } catch (err) {
    console.error("PUT reading error:", err.message);
    res.status(500).json({ error: "Could not update the reading." });
  }
});

// ─── DELETE /api/readings/:id ────────────────────────────────────────────────

router.delete("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Reading not found." });
    }

    res.json({ message: "Reading deleted." });
  } catch (err) {
    console.error("DELETE reading error:", err.message);
    res.status(500).json({ error: "Could not delete the reading." });
  }
});

export default router;

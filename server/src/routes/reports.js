import { Router } from "express";
import { query as qv } from "express-validator";
import pool from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// ─── Shared summary helper ───────────────────────────────────────────────────

async function fetchSummary(userId, startDate, endDate) {
  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int                          AS count,
       MAX(value)                             AS highest,
       MIN(value)                             AS lowest,
       ROUND(AVG(value)::numeric, 1)          AS average
     FROM readings
     WHERE user_id = $1 AND date >= $2 AND date <= $3`,
    [userId, startDate, endDate]
  );
  return rows[0];
}

// GET /api/reports/daily?date=YYYY-MM-DD
router.get(
  "/daily",
  requireAuth,
  [
    qv("date")
      .notEmpty()
      .withMessage("date query param is required.")
      .isISO8601()
      .withMessage("date must be in YYYY-MM-DD format."),
  ],
  validate,
  async (req, res) => {
    const { date } = req.query;

    try {
      const summary = await fetchSummary(req.user.id, date, date);

      // Also fetch individual readings so the UI can list them
      const { rows: readings } = await pool.query(
        `SELECT id, date, slot, value
         FROM readings
         WHERE user_id = $1 AND date = $2
         ORDER BY array_position(
           ARRAY['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'],
           slot
         )`,
        [req.user.id, date]
      );

      res.json({ date, summary, readings });
    } catch (err) {
      console.error("Daily report error:", err.message);
      res.status(500).json({ error: "Could not generate daily report." });
    }
  }
);

// GET /api/reports/month-to-date?date=YYYY-MM-DD
router.get(
  "/month-to-date",
  requireAuth,
  [
    qv("date")
      .notEmpty()
      .withMessage("date query param is required.")
      .isISO8601()
      .withMessage("date must be in YYYY-MM-DD format."),
  ],
  validate,
  async (req, res) => {
    const { date } = req.query;

    try {
      // Start from the 1st of the same month
      const startDate = date.slice(0, 7) + "-01";

      const summary = await fetchSummary(req.user.id, startDate, date);
      res.json({ startDate, endDate: date, summary });
    } catch (err) {
      console.error("Month-to-date report error:", err.message);
      res.status(500).json({ error: "Could not generate month-to-date report." });
    }
  }
);

// GET /api/reports/monthly?date=YYYY-MM-DD  (shows the PREVIOUS full month)
router.get(
  "/monthly",
  requireAuth,
  [
    qv("date")
      .notEmpty()
      .withMessage("date query param is required.")
      .isISO8601()
      .withMessage("date must be in YYYY-MM-DD format."),
  ],
  validate,
  async (req, res) => {
    const { date } = req.query;

    try {
      const ref = new Date(date);
      // Go to the 1st of the current month, then step back one day → last day of prev month
      const lastOfPrev = new Date(ref.getFullYear(), ref.getMonth(), 0);
      const firstOfPrev = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);

      const startDate = firstOfPrev.toISOString().slice(0, 10);
      const endDate = lastOfPrev.toISOString().slice(0, 10);

      const summary = await fetchSummary(req.user.id, startDate, endDate);
      res.json({ startDate, endDate, summary });
    } catch (err) {
      console.error("Monthly report error:", err.message);
      res.status(500).json({ error: "Could not generate monthly report." });
    }
  }
);

export default router;

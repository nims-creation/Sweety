import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body } from "express-validator";
import pool from "../db.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// POST /api/auth/register
router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required."),
    body("email").isEmail().withMessage("Please enter a valid email address."),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters."),
  ],
  validate,
  async (req, res) => {
    const { name, email, password } = req.body;

    try {
      // Check if the email is already taken
      const existing = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email.toLowerCase()]
      );
      if (existing.rows.length > 0) {
        return res
          .status(409)
          .json({ error: "An account with that email already exists." });
      }

      const hash = await bcrypt.hash(password, 12);

      const { rows } = await pool.query(
        "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
        [name, email.toLowerCase(), hash]
      );

      const user = rows[0];
      const token = signToken(user);

      res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (err) {
      console.error("Register error:", err.message);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  }
);

// POST /api/auth/login
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Please enter a valid email address."),
    body("password").notEmpty().withMessage("Password is required."),
  ],
  validate,
  async (req, res) => {
    const { email, password } = req.body;

    try {
      const { rows } = await pool.query(
        "SELECT id, name, email, password_hash FROM users WHERE email = $1",
        [email.toLowerCase()]
      );

      if (rows.length === 0) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const user = rows[0];
      const match = await bcrypt.compare(password, user.password_hash);

      if (!match) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const token = signToken(user);
      res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (err) {
      console.error("Login error:", err.message);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  }
);

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

export default router;

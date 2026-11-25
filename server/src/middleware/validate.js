import { validationResult } from "express-validator";

// Runs after express-validator chains; returns 422 with the first error message
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ error: errors.array()[0].msg });
  }
  next();
}

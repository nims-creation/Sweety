import app from "./app.js";
import pool from "./db.js";

const port = process.env.PORT || 4000;

// Quick DB connectivity test on startup
pool.query("SELECT 1").then(() => {
  console.log("Connected to PostgreSQL.");
  app.listen(port, () => {
    console.log(`Sweety API running at http://localhost:${port}`);
  });
}).catch((err) => {
  console.error("Could not connect to the database:", err.message);
  process.exit(1);
});

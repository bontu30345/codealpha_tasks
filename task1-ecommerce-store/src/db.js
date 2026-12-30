const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Copy .env.example to .env and fill it in.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

// Stops the app from crashing if an idle connection drops.
pool.on("error", (error) => console.error("Database connection error:", error.message));

module.exports = pool;

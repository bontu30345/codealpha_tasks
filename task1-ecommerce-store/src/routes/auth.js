const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../db");
const { startSession, endSession, requireAuth } = require("../middleware/auth");
const rateLimit = require("../middleware/rate-limit");

const router = express.Router();
const limit = rateLimit({ max: 10 });
// Used when an email does not exist, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const text = (value) => (typeof value === "string" ? value : "");

router.post("/register", limit, async (req, res) => {
  const body = req.body ?? {};
  const name = text(body.name).trim();
  const email = text(body.email).trim().toLowerCase();
  const password = text(body.password);

  if (name.length < 1 || name.length > 80) {
    return res.status(400).json({ error: "Enter a name (up to 80 characters)" });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter a valid email" });
  }
  // bcrypt only reads the first 72 bytes of a password.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: "Password must be 8 to 72 characters" });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const { rows } = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, passwordHash]
    );
    startSession(res, rows[0].id);
    res.status(201).json({ user: rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "That email is already registered" });
    }
    throw error;
  }
});

router.post("/login", limit, async (req, res) => {
  const body = req.body ?? {};
  const email = text(body.email).trim().toLowerCase();
  const password = text(body.password);

  const { rows } = await pool.query(
    "SELECT id, name, email, password_hash FROM users WHERE email = $1",
    [email]
  );
  const user = rows[0];
  const matches = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !matches) {
    return res.status(401).json({ error: "Email or password is wrong" });
  }

  startSession(res, user.id, body.remember === true);
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

router.post("/logout", (req, res) => {
  endSession(res);
  res.status(204).end();
});

router.get("/me", requireAuth, async (req, res) => {
  const { rows } = await pool.query("SELECT id, name, email FROM users WHERE id = $1", [req.userId]);
  if (!rows[0]) {
    endSession(res);
    return res.status(401).json({ error: "Please sign in" });
  }
  res.json({ user: rows[0] });
});

module.exports = router;

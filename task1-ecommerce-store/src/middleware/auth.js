const jwt = require("jsonwebtoken");

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error("JWT_SECRET in .env must be at least 32 characters.");
}

const COOKIE = "session";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true, // page scripts cannot read the cookie
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

// Without "Remember me" the cookie is dropped when the browser closes.
function startSession(res, userId, remember = true) {
  const token = jwt.sign({ userId }, secret, { algorithm: "HS256", expiresIn: "7d" });
  res.cookie(COOKIE, token, remember ? { ...cookieOptions, maxAge: WEEK_MS } : cookieOptions);
}

function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

// Put this in front of any route that needs a signed-in user.
function requireAuth(req, res, next) {
  try {
    const data = jwt.verify(req.cookies[COOKIE], secret, { algorithms: ["HS256"] });
    req.userId = data.userId;
  } catch {
    return res.status(401).json({ error: "Please sign in" });
  }
  next();
}

module.exports = { startSession, endSession, requireAuth };

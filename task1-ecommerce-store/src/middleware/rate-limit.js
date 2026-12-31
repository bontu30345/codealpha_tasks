// Slows down password guessing: a few tries per minute from one address.
function rateLimit({ max = 10, windowMs = 60_000 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    let entry = hits.get(req.ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(req.ip, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: "Too many tries. Wait a minute." });
    }
    next();
  };
}

module.exports = rateLimit;

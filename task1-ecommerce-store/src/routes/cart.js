const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const { summarize } = require("../pricing");

const router = express.Router();

const PRODUCT = `p.slug AS id, p.name, p.category, p.image_url AS "imageUrl",
  p.price_cents AS "priceCents", p.stock`;

const validQuantity = (q) => Number.isInteger(q) && q >= 1 && q <= 99;

// A guest cart comes from the browser, so check every part of it.
function readItems(body) {
  const items = body?.items;
  if (!Array.isArray(items) || items.length > 50) return null;
  const ok = items.every((i) => i && typeof i.id === "string" && i.id.length <= 100 && validQuantity(i.quantity));
  return ok ? items : null;
}

async function userCart(userId) {
  // Sold-out products are hidden, and quantities never go above the stock.
  const { rows } = await pool.query(
    `SELECT ${PRODUCT}, LEAST(c.quantity, p.stock) AS quantity
     FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.user_id = $1 AND p.stock > 0
     ORDER BY p.id`,
    [userId]
  );
  return summarize(rows);
}

// Prices for a visitor who has not logged in.
router.post("/quote", async (req, res) => {
  const items = readItems(req.body);
  if (!items) return res.status(400).json({ error: "Invalid cart" });
  const wanted = new Map(items.map((i) => [i.id, i.quantity]));
  const { rows } = await pool.query(`SELECT ${PRODUCT} FROM products p WHERE p.stock > 0 ORDER BY p.id`);
  res.json(summarize(rows
    .filter((p) => wanted.has(p.id))
    .map((p) => ({ ...p, quantity: Math.min(wanted.get(p.id), p.stock) }))));
});

router.get("/", requireAuth, async (req, res) => {
  res.json(await userCart(req.userId));
});

// After login, move the guest cart into the account.
router.post("/merge", requireAuth, async (req, res) => {
  const items = readItems(req.body);
  if (!items) return res.status(400).json({ error: "Invalid cart" });
  for (const item of items) {
    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       SELECT $1, p.id, LEAST($3::int, p.stock, 99) FROM products p WHERE p.slug = $2 AND p.stock > 0
       ON CONFLICT (user_id, product_id) DO UPDATE SET quantity =
         LEAST(cart_items.quantity + EXCLUDED.quantity,
               (SELECT stock FROM products WHERE id = cart_items.product_id), 99)`,
      [req.userId, item.id, item.quantity]
    );
  }
  res.json(await userCart(req.userId));
});

// Add a product, or change how many of it are in the cart.
router.put("/:slug", requireAuth, async (req, res) => {
  const quantity = req.body?.quantity;
  if (!validQuantity(quantity)) return res.status(400).json({ error: "Quantity must be 1 to 99" });
  const { rows } = await pool.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     SELECT $1, p.id, LEAST($3::int, p.stock) FROM products p WHERE p.slug = $2 AND p.stock > 0
     ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity
     RETURNING quantity`,
    [req.userId, req.params.slug, quantity]
  );
  if (!rows[0]) return res.status(409).json({ error: "Sorry, this product is not available" });
  res.json(await userCart(req.userId));
});

router.delete("/:slug", requireAuth, async (req, res) => {
  await pool.query(
    "DELETE FROM cart_items WHERE user_id = $1 AND product_id = (SELECT id FROM products WHERE slug = $2)",
    [req.userId, req.params.slug]
  );
  res.json(await userCart(req.userId));
});

module.exports = router;

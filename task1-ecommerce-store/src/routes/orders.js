const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const { summarize } = require("../pricing");

const router = express.Router();
router.use(requireAuth); // every order route needs a logged-in user

const text = (value) => (typeof value === "string" ? value.trim() : "");

// Returns the cleaned delivery details, or an error message.
function readDetails(body = {}) {
  const d = {
    name: text(body.fullName), email: text(body.email), phone: text(body.phone),
    address: text(body.address), city: text(body.city), postal: text(body.postal),
  };
  if (d.name.length < 2 || d.name.length > 80) return { error: "Please enter your full name" };
  if (d.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return { error: "Enter a valid email address" };
  if (d.phone.length > 30 || !/^\+?[\d\s()-]{7,}$/.test(d.phone)) return { error: "Enter a valid phone number" };
  if (d.address.length < 5 || d.address.length > 200) return { error: "Enter your street address" };
  if (d.city.length < 2 || d.city.length > 80) return { error: "Enter your city" };
  if (d.postal.length > 20) return { error: "That postal code is too long" };
  return { details: d };
}

// One order with its items, always limited to the logged-in user.
const ORDER_QUERY = `SELECT o.id, 'NM-' || (100000 + o.id) AS number, o.status, o.created_at AS "createdAt",
    o.subtotal_cents AS "subtotalCents", o.shipping_cents AS "shippingCents", o.total_cents AS "totalCents",
    o.shipping_name AS name, o.shipping_address AS address, o.shipping_city AS city, o.shipping_postal AS postal,
    (SELECT json_agg(json_build_object('name', i.product_name, 'imageUrl', p.image_url,
              'priceCents', i.unit_price_cents, 'quantity', i.quantity) ORDER BY i.product_id)
     FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = o.id) AS items
  FROM orders o WHERE o.user_id = $1`;

router.post("/", async (req, res) => {
  const { details, error } = readDetails(req.body);
  if (error) return res.status(400).json({ error });

  // A transaction: every step below is saved together, or none of it is.
  const client = await pool.connect();
  const stop = async (status, message) => {
    await client.query("ROLLBACK");
    res.status(status).json({ error: message });
  };
  try {
    await client.query("BEGIN");
    // FOR UPDATE locks these rows, so two buyers cannot take the same last item.
    const { rows } = await client.query(
      `SELECT p.id AS "productId", p.name, p.price_cents AS "priceCents", p.stock,
              LEAST(c.quantity, p.stock) AS quantity
       FROM cart_items c JOIN products p ON p.id = c.product_id
       WHERE c.user_id = $1 AND p.stock > 0
       ORDER BY p.id FOR UPDATE OF c, p`,
      [req.userId]
    );
    if (!rows.length) return await stop(400, "Your cart is empty");

    const sum = summarize(rows);
    // If stock or prices changed since the page was shown, let the buyer look again.
    if (req.body.expectedTotalCents !== sum.totalCents) {
      return await stop(409, "Your cart has changed. Please check the total and try again.");
    }

    const order = await client.query(
      `INSERT INTO orders (user_id, subtotal_cents, shipping_cents, total_cents, shipping_name,
                           shipping_email, shipping_phone, shipping_address, shipping_city, shipping_postal)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [req.userId, sum.subtotalCents, sum.shippingCents, sum.totalCents, details.name,
        details.email, details.phone, details.address, details.city, details.postal]
    );
    const orderId = order.rows[0].id;

    for (const item of sum.items) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, item.productId, item.name, item.priceCents, item.quantity]
      );
      await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [item.quantity, item.productId]);
    }
    await client.query("DELETE FROM cart_items WHERE user_id = $1", [req.userId]);
    await client.query("COMMIT");
    res.status(201).json({ orderId });
  } catch (problem) {
    await client.query("ROLLBACK");
    throw problem;
  } finally {
    client.release();
  }
});

router.get("/", async (req, res) => {
  const { rows } = await pool.query(`${ORDER_QUERY} ORDER BY o.id DESC`, [req.userId]);
  res.json({ orders: rows });
});

router.get("/:id", async (req, res) => {
  const id = /^\d{1,9}$/.test(req.params.id) ? Number(req.params.id) : 0;
  const { rows } = await pool.query(`${ORDER_QUERY} AND o.id = $2`, [req.userId, id]);
  if (!rows[0]) return res.status(404).json({ error: "Order not found" });
  res.json({ order: rows[0] });
});

module.exports = router;

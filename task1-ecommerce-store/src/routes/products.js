const express = require("express");
const pool = require("../db");

const router = express.Router();

const COLUMNS = `slug AS id, name, category, description, image_url AS "imageUrl",
  price_cents AS "priceCents", stock, rating::float AS rating,
  review_count AS "reviewCount", featured`;

router.get("/", async (req, res) => {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM products ORDER BY products.id`);
  res.json({ products: rows });
});

router.get("/:slug", async (req, res) => {
  // $1 keeps whatever is typed in the address from being run as SQL.
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM products WHERE slug = $1`, [req.params.slug]);
  if (!rows[0]) return res.status(404).json({ error: "Product not found" });
  res.json({ product: rows[0] });
});

module.exports = router;

const bcrypt = require("bcryptjs");
const pool = require("../src/db");
const { PRODUCTS, FEATURED } = require("./products");

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const p of PRODUCTS) {
      await client.query(
        `INSERT INTO products (slug, name, category, price_cents, stock, description,
                               image_url, rating, review_count, featured)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (slug) DO NOTHING`,
        [p.id, p.name, p.cat, Math.round(p.price * 100), p.stock, p.desc,
          p.img, p.rating, p.reviews, FEATURED.includes(p.id)]
      );
    }
    // Demo account for local testing only.
    const passwordHash = await bcrypt.hash("demo-password-1", 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING`,
      ["Demo Shopper", "demo@shop.test", passwordHash]
    );
    await client.query("COMMIT");
    console.log(`Seed finished: ${PRODUCTS.length} products and 1 demo user.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

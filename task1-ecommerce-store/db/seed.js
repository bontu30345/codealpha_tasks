const bcrypt = require("bcryptjs");
const pool = require("../src/db");

// [slug, name, category, icon, price in cents, stock, description]
const products = [
  ["mechanical-keyboard", "Mechanical Keyboard", "Peripherals", "⌨️", 7999, 25, "Compact 75% keyboard with tactile switches and white backlight."],
  ["wireless-mouse", "Wireless Mouse", "Peripherals", "🖱️", 3499, 40, "Quiet, comfortable mouse with a rechargeable battery."],
  ["usb-c-hub", "USB-C Hub", "Peripherals", "🔌", 4599, 30, "Seven ports including HDMI, USB-A and an SD card reader."],
  ["hd-webcam", "HD Webcam", "Peripherals", "📷", 5499, 18, "1080p webcam with a built-in microphone and privacy cover."],
  ["noise-cancelling-headphones", "Noise Cancelling Headphones", "Audio", "🎧", 12999, 12, "Over-ear headphones with 30 hours of battery life."],
  ["desk-speaker", "Desk Speaker", "Audio", "🔊", 3999, 22, "Small stereo speaker with clear sound for your desk."],
  ["laptop-stand", "Laptop Stand", "Desk", "💻", 2999, 35, "Adjustable aluminium stand that raises your screen to eye level."],
  ["led-desk-lamp", "LED Desk Lamp", "Desk", "💡", 2499, 50, "Dimmable lamp with three colour temperatures."],
  ["desk-mat", "Desk Mat", "Desk", "🟦", 1899, 60, "Large water-resistant mat with stitched edges."],
  ["code-hoodie", "Code Hoodie", "Apparel", "🧥", 4499, 20, "Soft dark hoodie with a small terminal print."],
  ["developer-mug", "Developer Mug", "Apparel", "☕", 1299, 80, "Ceramic mug that holds 350 ml."],
  ["sticker-pack", "Sticker Pack", "Apparel", "✨", 599, 3, "Twenty vinyl stickers. Low stock, useful for testing checkout."],
];

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const p of products) {
      await client.query(
        `INSERT INTO products (slug, name, category, icon, price_cents, stock, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (slug) DO NOTHING`,
        p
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
    console.log(`Seed finished: ${products.length} products and 1 demo user.`);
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
